// Sarvam AI provider: Saaras (speech-to-text), Sarvam LLM (chat), Bulbul (TTS).
// Endpoints and model ids verified against https://docs.sarvam.ai (Dec 2026):
//   POST /speech-to-text                 multipart, model saaras:v4 (keyterms supported on v4)
//   POST /v1/chat/completions            OpenAI-compatible, stream=true -> SSE
//   POST /text-to-speech/stream          chunked binary audio, bulbul:v3 or bulbul:v4-flash
import { cfg } from '../config.js';
import { HttpError } from '../http.js';

const KEYTERMS = ['EkStep', 'VoicERA', 'AI4Bharat', 'MahaVISTAAR', 'BharatVISTAAR', 'Sarlaben', 'BlueDots', 'Bhili', 'BHASHINI', 'Sarvam', 'AMUL'];

function headers(extra = {}) {
  return { 'api-subscription-key': cfg.sarvamKey, ...extra };
}

/** Map provider failures to user-safe errors; detect exhausted credits. */
export async function providerError(res, where) {
  const body = await res.text().catch(() => '');
  console.error(JSON.stringify({ level: 'error', provider: 'sarvam', where, status: res.status, body: body.slice(0, 400) }));
  const lower = body.toLowerCase();
  if (res.status === 402 || /credit|insufficient|balance|quota exceeded|payment/.test(lower)) {
    return new HttpError(503, 'credits_exhausted', 'The voice service is temporarily unavailable');
  }
  if (res.status === 429) return new HttpError(429, 'provider_busy', 'The voice service is busy, please try again');
  if (res.status === 401 || res.status === 403) return new HttpError(503, 'provider_auth', 'The voice service is not configured correctly');
  return new HttpError(502, 'provider_error', 'The voice service had a problem');
}

export async function transcribe({ audio, lang, signal }) {
  const send = async (withKeyterms) => {
    const fd = new FormData();
    fd.append('file', new Blob([audio], { type: 'audio/wav' }), 'speech.wav');
    fd.append('model', cfg.sttModel);
    fd.append('mode', cfg.sttMode);
    fd.append('language_code', lang || 'unknown');
    if (withKeyterms && cfg.sttModel === 'saaras:v4') fd.append('keyterms', JSON.stringify(KEYTERMS));
    return fetch(`${cfg.sarvamBase}/speech-to-text`, { method: 'POST', headers: headers(), body: fd, signal });
  };
  let res = await send(true);
  if (res.status === 400) res = await send(false); // retry without optional fields
  if (!res.ok) throw await providerError(res, 'stt');
  const j = await res.json();
  return { transcript: (j.transcript || '').trim(), language: j.language_code || lang };
}

/** Async generator yielding {text} deltas and finally {usage}. */
export async function* chatStream({ messages, signal }) {
  const body = {
    model: cfg.llmModel,
    messages,
    stream: true,
    temperature: cfg.llmTemperature,
    max_tokens: cfg.llmMaxTokens,
  };
  // sarvam-105b reasons by default; voice needs low latency, so turn it off.
  if (cfg.llmModel === 'sarvam-105b') body.reasoning_effort = null;
  const res = await fetch(`${cfg.sarvamBase}/v1/chat/completions`, {
    method: 'POST',
    headers: headers({ 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.sarvamKey}` }),
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw await providerError(res, 'llm');

  const ctype = res.headers.get('content-type') || '';
  if (!ctype.includes('event-stream')) {
    // Non-streaming fallback
    const j = await res.json();
    const text = j.choices?.[0]?.message?.content || '';
    if (text) yield { text };
    if (j.usage) yield { usage: j.usage };
    return;
  }

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') return;
      let j;
      try {
        j = JSON.parse(data);
      } catch {
        continue;
      }
      const delta = j.choices?.[0]?.delta?.content ?? j.choices?.[0]?.message?.content;
      if (delta) yield { text: delta };
      if (j.usage) yield { usage: j.usage };
    }
  }
}

/** Returns the upstream Response whose body is a chunked audio stream. */
export async function synthesize({ text, lang, signal }) {
  const body = {
    text,
    language_code: lang,
    model: cfg.ttsModel,
    speaker: cfg.ttsSpeaker,
    pace: cfg.ttsPace,
    speech_sample_rate: cfg.ttsSampleRate,
    output_audio_codec: 'mp3',
    output_audio_bitrate: '64k',
    enable_preprocessing: true,
  };
  if (cfg.ttsDictId) body.dict_id = cfg.ttsDictId;
  const post = (b) =>
    fetch(`${cfg.sarvamBase}/text-to-speech/stream`, {
      method: 'POST',
      headers: headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(b),
      signal,
    });
  let res = await post(body);
  if (res.status === 400 || res.status === 422) {
    // The REST endpoint names the field target_language_code; retry with that spelling.
    const { language_code, ...rest } = body;
    res = await post({ ...rest, target_language_code: language_code });
  }
  if (!res.ok) throw await providerError(res, 'tts');
  return res;
}
