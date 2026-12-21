// POST /api/chat -> Server-Sent Events
// body: { messages: [{role:'user'|'assistant', content}], lang, section, mode: 'voice'|'text' }
// events:
//   meta    { sources:[{title,url,updated}], followups:[...] }
//   lang    { code }               language switch detected (deterministic)
//   navigate { action }            section to scroll to now (allowlisted, from retrieval)
//   scope   { category, count }    the question was outside the website's scope
//   end     { reason }             the guide is ending the conversation (repeated off-topic or abuse)
//   delta   { text }               streamed reply text (action tags removed)
//   actions { actions:[...] }      validated website actions
//   done    { ms, firstTokenMs }
//   error   { error, message }
import { LANG_CODES } from '../lib/config.js';
import { guard, corsHeaders, HttpError } from '../lib/http.js';
import { readToken, checkSessionRate, endSession } from '../lib/session.js';
import { activeRemove } from '../lib/store.js';
import { assertBudget, record, estimateTokens } from '../lib/usage.js';
import { buildContext, retrieve, pickNavigation } from '../lib/retrieval.js';
import { buildSystemPrompt } from '../lib/prompt.js';
import { resolveActions } from '../lib/actions.js';
import { detectLanguageSwitch } from '../lib/intent.js';
import { getProvider } from '../lib/providers/index.js';
import { StreamFilter } from '../lib/streamfilter.js';
import { classify, scopeReply, OFFTOPIC_NUDGE_AT, OFFTOPIC_END_AT, ABUSE_END_AT } from '../lib/scope.js';
import { incr, set } from '../lib/store.js';

const SECTIONS = new Set(['home', 'stories', 'deployments', 'infrastructure', 'partners', 'programmes', 'team', 'events', 'resources', 'joinus']);

function sanitizeMessages(raw) {
  if (!Array.isArray(raw)) throw new HttpError(400, 'bad_request', 'messages required');
  const msgs = raw
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') throw new HttpError(400, 'bad_request', 'last message must be from the user');
  return msgs;
}

export const POST = guard(async (request) => {
  const s = readToken(request);
  await checkSessionRate(s.sid, 'turn');
  await assertBudget();

  const body = await request.json().catch(() => ({}));
  const messages = sanitizeMessages(body.messages);
  let lang = LANG_CODES.has(body.lang) ? body.lang : 'en-IN';
  const section = SECTIONS.has(body.section) ? body.section : 'home';
  const mode = body.mode === 'text' ? 'text' : 'voice';
  const userText = messages[messages.length - 1].content;

  const switched = detectLanguageSwitch(userText, lang);
  if (switched) lang = switched;

  // ---- Scope guard, layer 1: answer clearly out-of-scope messages without the model ----
  const category = switched ? 'in' : classify(userText, { hasHistory: messages.length > 1 });
  if (!['in', 'unsure'].includes(category)) return scopeResponse(request, s.sid, category, lang, switched);

  // Retrieval uses the latest question plus a little recent context.
  const recent = messages.slice(-3).map((m) => m.content).join(' ');
  const { context, hits, site } = buildContext(userText + ' ' + recent, section);
  const system = buildSystemPrompt({ lang, context, section, mode });
  const top = hits.length ? hits.map((h) => h.doc) : [];
  // Agentic navigation: decided from the visitor's own words only, from the allowlist only.
  // Not for 'unsure' questions: the model may still decline them.
  const navId = category === 'in' ? pickNavigation(retrieve(userText, { section })) : null;
  const navigate = navId ? resolveActions([navId], 1)[0] || null : null;

  const enc = new TextEncoder();
  const t0 = Date.now();
  const provider = getProvider();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event, data) => controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      let full = '';
      let usage = null;
      let firstTokenMs = null;
      const filter = new StreamFilter();
      try {
        if (switched) send('lang', { code: switched });
        if (navigate) send('navigate', { action: navigate });
        send('meta', {
          sources: [...top, ...site.map((h) => h.doc)].slice(0, 2).map((d) => ({ title: d.title, url: d.url, updated: d.updated })),
          followups: (top[0]?.followups || []).slice(0, 3),
        });
        for await (const part of provider.chatStream({ messages: [{ role: 'system', content: system }, ...messages], signal: request.signal })) {
          if (part.usage) { usage = part.usage; continue; }
          if (firstTokenMs === null) firstTokenMs = Date.now() - t0;
          full += part.text;
          const clean = filter.push(part.text);
          if (clean) send('delta', { text: clean });
        }
        const tail = filter.flush();
        if (tail) send('delta', { text: tail });

        // Scope guard, layer 2: the model flagged its reply as off-topic
        const modelOffTopic = filter.tags.some((t) => /off\s*-?topic/i.test(t));
        if (modelOffTopic) {
          const count = await incr(`vai:off:${s.sid}`, 1, 900);
          send('scope', { category: 'model', count });
          if (count >= OFFTOPIC_END_AT) { send('delta', { text: ' ' + scopeReply('end', lang) }); send('end', { reason: 'offtopic' }); await endSession(s.sid); await activeRemove(s.sid); }
          else if (count >= OFFTOPIC_NUDGE_AT) send('delta', { text: ' ' + scopeReply('nudgeEnd', lang) });
          const inTok = usage?.prompt_tokens ?? estimateTokens(system);
          await Promise.all([record('llm_in_tokens', inTok), record('llm_out_tokens', usage?.completion_tokens ?? estimateTokens(full))]);
          send('done', { ms: Date.now() - t0, firstTokenMs, lang });
          return;
        }
        await set(`vai:off:${s.sid}`, 0, 900); // on-topic again: reset the off-topic streak

        const modelActions = resolveActions(filter.actionIds(), 3);
        // If retrieval did not pick a section, follow the model's first (allowlisted) scroll action.
        const late = !navigate && modelActions.find((a) => a.kind === 'scroll');
        if (late) send('navigate', { action: late });
        let actions = modelActions;
        if (!actions.length && top.length) actions = resolveActions(top[0].actions, 2); // fallback from retrieval
        if (actions.length) send('actions', { actions });

        const inTok = usage?.prompt_tokens ?? estimateTokens(system + messages.map((m) => m.content).join(' '));
        const outTok = usage?.completion_tokens ?? estimateTokens(full);
        await Promise.all([record('llm_in_tokens', inTok), record('llm_out_tokens', outTok)]);
        send('done', { ms: Date.now() - t0, firstTokenMs, lang });
      } catch (e) {
        if (e?.name !== 'AbortError') {
          console.error(JSON.stringify({ level: 'error', where: '/api/chat', msg: String(e?.message || e) }));
          send('error', { error: e?.code || 'server_error', message: e?.publicMessage || 'Something went wrong' });
        }
      } finally {
        try { controller.close(); } catch {}
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
      ...corsHeaders(request),
    },
  });
});

// Fixed, localised reply for out-of-scope messages. No model call, no navigation.
async function scopeResponse(request, sid, category, lang, switched) {
  const enc = new TextEncoder();
  const isAbuse = category === 'abuse';
  const count = await incr(`vai:${isAbuse ? 'abuse' : 'off'}:${sid}`, 1, 900);
  const ending = isAbuse ? count >= ABUSE_END_AT : count >= OFFTOPIC_END_AT;
  const kind = category === 'advice' ? 'advice' : isAbuse ? 'abuse' : 'off';
  let text = ending ? scopeReply('end', lang) : scopeReply(kind, lang);
  if (!ending && !isAbuse && count >= OFFTOPIC_NUDGE_AT) text += ' ' + scopeReply('nudgeEnd', lang);
  if (ending) { await endSession(sid); await activeRemove(sid); }
  console.log(JSON.stringify({ level: 'info', scope: category, count })); // category only, never the message
  const events = [];
  if (switched) events.push(['lang', { code: switched }]);
  events.push(['meta', { sources: [], followups: HOME_FOLLOWUPS }]);
  events.push(['scope', { category, count }]);
  events.push(['delta', { text }]);
  if (ending) events.push(['end', { reason: isAbuse ? 'abuse' : 'offtopic' }]);
  events.push(['done', { ms: 0, firstTokenMs: 0, lang, scope: category }]);
  const body = events.map(([e, d]) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`).join('');
  return new Response(enc.encode(body), {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders(request) },
  });
}

const HOME_FOLLOWUPS = ['What is EkStep doing in Voice AI?', 'Where is Voice AI making an impact?', 'How can I build with Voice AI?'];

export const OPTIONS = POST;
