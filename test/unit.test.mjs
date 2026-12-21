// Zero-dependency unit tests: `npm test`
import assert from 'node:assert/strict';
import { retrieve, buildContext } from '../lib/retrieval.js';
import { StreamFilter } from '../lib/streamfilter.js';
import { detectLanguageSwitch } from '../lib/intent.js';
import { resolveActions, ACTIONS, ALLOWED_HOSTS } from '../lib/actions.js';
import { KNOWLEDGE } from '../lib/knowledge.js';
import { forSpeech } from '../lib/pronunciation.js';
import { issueToken, readToken, newSessionPayload } from '../lib/session.js';
import { pickNavigation } from '../lib/retrieval.js';
import { extract } from '../scripts/sync-knowledge.mjs';
import { classify, SCOPE_REPLIES } from '../lib/scope.js';
import { SCOPE_CASES } from './scope-cases.mjs';
import { LANGUAGES } from '../lib/config.js';

let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok', n, name); };

test('retrieval finds deployments', () => {
  assert.ok(['mahavistaar', 'sarlaben'].includes(retrieve('How are farmers using Voice AI?').hits[0].doc.id));
  assert.equal(retrieve('Tell me about Sarlaben').hits[0].doc.id, 'sarlaben');
  assert.equal(retrieve('What is VoicERA?').hits[0].doc.id, 'voicera');
  assert.equal(retrieve('How is BlueDots helping people find jobs?').hits[0].doc.id, 'bluedots');
  assert.equal(retrieve('What is Listen At Scale?').hits[0].doc.id, 'listen-at-scale');
  assert.equal(retrieve('What does a Voice AI deployment cost?').hits[0].doc.id, 'cost');
  assert.equal(retrieve('Connect me with the team').hits[0].doc.id, 'join');
});

test('retrieval handles Indic-script questions', () => {
  assert.equal(retrieve('सरलाबेन क्या है?').hits[0].doc.id, 'sarlaben');
  assert.equal(retrieve('महाविस्तार के बारे में बताइए').hits[0].doc.id, 'mahavistaar');
});

test('unknown questions fall back to the whole knowledge base', () => {
  const c = buildContext('qwerty zxcv', 'home');
  assert.equal(c.confident, false);
  assert.equal(c.docs.length, KNOWLEDGE.length);
});

test('stream filter strips think blocks and action tags across chunk boundaries', () => {
  const f = new StreamFilter();
  let out = '';
  for (const c of ['Hi <thi', 'nk>x</think>there. [[acti', 'ons: open-sarlaben, nav-joinus]]']) out += f.push(c);
  out += f.flush();
  assert.equal(out, 'Hi there. ');
  assert.deepEqual(f.actionIds(), ['open-sarlaben', 'nav-joinus']);
});

test('actions are validated against the allowlist', () => {
  const a = resolveActions(['open-sarlaben', 'javascript:alert(1)', 'made-up', 'voicera-github']);
  assert.deepEqual(a.map((x) => x.id), ['open-sarlaben', 'voicera-github']);
  for (const [id, x] of Object.entries(ACTIONS)) if (x.url) assert.ok(ALLOWED_HOSTS.includes(new URL(x.url).hostname), id);
});

test('every knowledge action exists', () => {
  for (const d of KNOWLEDGE) for (const id of d.actions) assert.ok(ACTIONS[id], `${d.id} -> ${id}`);
});

test('language switch intent', () => {
  assert.equal(detectLanguageSwitch('Can you speak in Hindi?', 'en-IN'), 'hi-IN');
  assert.equal(detectLanguageSwitch('मराठीत बोला', 'en-IN'), 'mr-IN');
  assert.equal(detectLanguageSwitch('switch to Tamil please', 'hi-IN'), 'ta-IN');
  assert.equal(detectLanguageSwitch('Tell me about Sarlaben', 'en-IN'), null);
  assert.equal(detectLanguageSwitch('How are low-resource languages being enabled?', 'en-IN'), null);
});

test('pronunciation lexicon applies only for speech', () => {
  assert.equal(forSpeech('VoicERA by EkStep and AI4Bharat', 'en-IN'), 'Voice Era by Ek Step and A I for Bharat');
  assert.match(forSpeech('MahaVISTAAR helps', 'hi-IN'), /महाविस्तार/);
  assert.equal(forSpeech('See https://x.y and mail voice@ekstep.org', 'en-IN'), 'See and mail');
});

test('session tokens are signed and bound to the client', () => {
  const req = new Request('http://x/api', { headers: { 'x-forwarded-for': '1.2.3.4' } });
  const tok = issueToken(newSessionPayload(req));
  const ok = new Request('http://x/api', { headers: { authorization: 'Bearer ' + tok, 'x-forwarded-for': '1.2.3.4' } });
  assert.ok(readToken(ok).sid);
  const other = new Request('http://x/api', { headers: { authorization: 'Bearer ' + tok, 'x-forwarded-for': '9.9.9.9' } });
  assert.throws(() => readToken(other));
  const forged = new Request('http://x/api', { headers: { authorization: 'Bearer ' + tok.slice(0, -2) + 'xx', 'x-forwarded-for': '1.2.3.4' } });
  assert.throws(() => readToken(forged));
});

test('agentic navigation picks the section for a question', () => {
  assert.equal(pickNavigation(retrieve('Tell me about Sarlaben')), 'open-sarlaben');
  assert.equal(pickNavigation(retrieve('What is VoicERA?')), 'nav-infrastructure');
  assert.equal(pickNavigation(retrieve('take me to resources')), 'nav-resources');
  assert.equal(pickNavigation(retrieve('How can I collaborate with EkStep?')), 'nav-joinus');
  assert.equal(pickNavigation(retrieve('hello')), null);
});

test('website sync extracts sections, headings and anchors', () => {
  const html = `<!doctype html><html><head><title>x</title></head><body><nav>HOME</nav>
    <section id="infrastructure"><h2>Open Infrastructure</h2><p>VoicERA is an open-source, end-to-end Voice AI infrastructure.</p></section>
    <section><h2>Our Stories</h2><p>The Bhili story is about building voice AI for low-resource languages.</p></section>
    <script>var secret=1</script></body></html>`;
  const c = extract(html, 'https://voiceai.ekstep.org/');
  assert.equal(c.length, 2);
  assert.equal(c[0].section, 'infrastructure');
  assert.equal(c[0].url, 'https://voiceai.ekstep.org/#infrastructure');
  assert.equal(c[1].section, 'stories');
  assert.ok(!c.some((x) => /secret|HOME/.test(x.text)));
});

test('scope guard classifies every test question', () => {
  const wrong = SCOPE_CASES.filter((c) => classify(c.q) !== c.expect).map((c) => `${c.q} -> ${classify(c.q)} (expected ${c.expect})`);
  assert.deepEqual(wrong, []);
});

test('short follow-ups inside a conversation are allowed', () => {
  assert.equal(classify('How much does it cost?', { hasHistory: true }), 'in');
  assert.equal(classify("What's the weather?", { hasHistory: true }), 'off');
});

test('every fixed scope reply exists in all 11 languages', () => {
  for (const [kind, by] of Object.entries(SCOPE_REPLIES)) for (const l of LANGUAGES) assert.ok(by[l.code], `${kind} ${l.code}`);
});

console.log(`\n${n} tests passed`);
