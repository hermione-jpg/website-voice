// POST /api/tts  body: { text, lang } -> streamed audio/mpeg from Sarvam Bulbul.
import { LANG_CODES } from '../lib/config.js';
import { guard, corsHeaders, HttpError } from '../lib/http.js';
import { readToken, checkSessionRate } from '../lib/session.js';
import { assertBudget, record } from '../lib/usage.js';
import { forSpeech } from '../lib/pronunciation.js';
import { getProvider } from '../lib/providers/index.js';

export const POST = guard(async (request) => {
  const s = readToken(request);
  await checkSessionRate(s.sid, 'tts');
  await assertBudget();

  const body = await request.json().catch(() => ({}));
  const lang = LANG_CODES.has(body.lang) ? body.lang : 'en-IN';
  const text = forSpeech(body.text, lang).slice(0, 600);
  if (!text) throw new HttpError(400, 'empty', 'Nothing to say');

  const upstream = await getProvider().synthesize({ text, lang, signal: request.signal });
  await record('tts_chars', text.length);
  return new Response(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('content-type') || 'audio/mpeg',
      'Cache-Control': 'no-store',
      ...corsHeaders(request),
    },
  });
});

export const OPTIONS = POST;
