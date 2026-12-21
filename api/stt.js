// POST /api/stt  body: audio/wav (16 kHz mono PCM, max ~30 s)
// Headers: Authorization: Bearer <session token>, X-VAI-Lang: hi-IN
// Audio is forwarded to Sarvam and never stored.
import { LANG_CODES } from '../lib/config.js';
import { guard, json, HttpError } from '../lib/http.js';
import { readToken, checkSessionRate } from '../lib/session.js';
import { assertBudget, record } from '../lib/usage.js';
import { getProvider } from '../lib/providers/index.js';

const MAX_BYTES = 1_000_000; // ~31 s of 16 kHz 16-bit mono

export const POST = guard(async (request) => {
  const s = readToken(request);
  await checkSessionRate(s.sid, 'stt');
  await assertBudget();

  const lang = request.headers.get('x-vai-lang');
  const audio = new Uint8Array(await request.arrayBuffer());
  if (audio.byteLength < 2000) throw new HttpError(400, 'too_short', 'Audio too short');
  if (audio.byteLength > MAX_BYTES) throw new HttpError(413, 'too_long', 'Audio too long');

  const t0 = Date.now();
  const out = await getProvider().transcribe({ audio, lang: LANG_CODES.has(lang) ? lang : 'unknown', signal: request.signal });
  const seconds = Math.max(1, Math.ceil((audio.byteLength - 44) / 32000)); // billed per second, rounded up
  await record('stt_seconds', seconds);
  return json(request, { ...out, ms: Date.now() - t0 });
});

export const OPTIONS = POST;
