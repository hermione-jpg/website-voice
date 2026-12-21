// Local stand-in for api.sarvam.ai used ONLY by automated tests
// (SARVAM_BASE_URL=http://localhost:4010). It returns canned data and must
// never be used to present responses as a working integration.
import http from 'node:http';

const PORT = Number(process.env.MOCK_PORT || 4010);
export const calls = [];

function wavTone(seconds, rate = 22050) {
  const n = Math.floor(seconds * rate);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 220 * i) / rate) * 9000 * Math.min(1, i / 800, (n - i) / 800)), 44 + i * 2);
  return buf;
}

const REPLY = 'Farmers are getting agricultural and dairy advice through conversations in their own languages. Would you like to explore MahaVISTAAR or Sarlaben? [[actions: open-mahavistaar, open-sarlaben, not-a-real-action]]';

http
  .createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);
    const key = req.headers['api-subscription-key'];
    calls.push({ path: req.url, key, size: body.length });
    console.log(`[mock-sarvam] ${req.method} ${req.url} key=${key ? 'yes' : 'no'} bytes=${body.length}`);
    if (!key) { res.writeHead(401).end('{"error":"no key"}'); return; }
    if (req.url === '/speech-to-text') {
      const s = body.toString('latin1');
      const model = /name="model"\r\n\r\n([^\r]+)/.exec(s)?.[1];
      setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ request_id: 'mock', transcript: 'How are farmers using Voice AI?', language_code: 'en-IN', _model: model }));
      }, 150);
      return;
    }
    if (req.url === '/v1/chat/completions') {
      const j = JSON.parse(body.toString());
      if (!Array.isArray(j.messages) || j.messages[0].role !== 'system') { res.writeHead(400).end('{"error":"bad"}'); return; }
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      const last = j.messages[j.messages.length - 1].content || '';
      const reply = /washing machine|quantum|goa/i.test(last)
        ? "I can only help with EkStep's Voice AI work. Would you like to hear about VoicERA? [[offtopic]]"
        : REPLY;
      const parts = reply.match(/.{1,12}/gs);
      let i = 0;
      const iv = setInterval(() => {
        if (i < parts.length) res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: parts[i++] } }] })}\n\n`);
        else {
          res.write(`data: ${JSON.stringify({ choices: [{ delta: {} }], usage: { prompt_tokens: 1800, completion_tokens: 60 } })}\n\n`);
          res.write('data: [DONE]\n\n');
          res.end();
          clearInterval(iv);
        }
      }, 25);
      return;
    }
    if (req.url === '/text-to-speech/stream') {
      const j = JSON.parse(body.toString());
      const secs = Math.min(3, Math.max(0.4, (j.text || '').length * 0.03));
      res.writeHead(200, { 'Content-Type': 'audio/wav' });
      res.end(wavTone(secs));
      return;
    }
    res.writeHead(404).end();
  })
  .listen(PORT, () => console.log(`[mock-sarvam] listening on ${PORT}`));
