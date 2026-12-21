// POST /api/analytics  (sent with navigator.sendBeacon)
// Privacy-preserving: only allowlisted event names and low-cardinality
// dimensions are accepted. Conversation content is never accepted or stored.
import { guard, json, dayKey } from '../lib/http.js';
import { incr } from '../lib/store.js';

const EVENTS = new Set([
  'cta_click', 'panel_open', 'panel_minimise', 'panel_close', 'conversation_start', 'conversation_complete',
  'conversation_abandon', 'language_select', 'suggestion_click', 'navigation_action', 'collaboration_click',
  'latency', 'interruption', 'error', 'text_mode', 'mic_denied', 'session_limit', 'off_topic', 'noise_ignored',
]);
const DIMS = ['placement', 'lang', 'section', 'action', 'code', 'bucket', 'mode', 'reason', 'outcome', 'category'];
const TTL = 60 * 60 * 24 * 100;

function bucket(ms) {
  if (ms < 1000) return '<1s';
  if (ms < 1500) return '1-1.5s';
  if (ms < 2000) return '1.5-2s';
  if (ms < 3000) return '2-3s';
  return '3s+';
}

export const POST = guard(async (request) => {
  const text = await request.text();
  let events;
  try {
    const parsed = JSON.parse(text);
    events = Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return json(request, { ok: false }, 400);
  }
  const day = dayKey();
  const work = [];
  for (const e of events.slice(0, 20)) {
    if (!e || !EVENTS.has(e.name)) continue;
    const props = {};
    for (const d of DIMS) if (typeof e[d] === 'string' && e[d].length <= 40) props[d] = e[d].replace(/[^\w.<>+-]/g, '_');
    if (e.name === 'latency' && Number.isFinite(e.ms)) props.bucket = bucket(e.ms);
    work.push(incr(`vai:an:${day}:${e.name}`, 1, TTL));
    for (const [k, v] of Object.entries(props)) work.push(incr(`vai:an:${day}:${e.name}:${k}=${v}`, 1, TTL));
    if (Number.isFinite(e.ms) && e.ms < 600000) {
      work.push(incr(`vai:an:${day}:${e.name}:ms_total`, Math.round(e.ms), TTL));
    }
    console.log(JSON.stringify({ level: 'info', analytics: e.name, ...props, ms: Number.isFinite(e.ms) ? Math.round(e.ms) : undefined }));
  }
  await Promise.all(work);
  return json(request, { ok: true });
});

export const OPTIONS = POST;
