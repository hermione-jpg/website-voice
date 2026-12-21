// Zero-dependency local dev server that mimics Vercel: serves /public and runs
// /api/*.js handlers (Web-standard Request -> Response). `npm run dev`.
// You can also use `vercel dev` if you have the Vercel CLI.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, extname, dirname, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Readable } from 'node:stream';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Load .env.local / .env (simple KEY=VALUE lines) without overriding real env.
for (const f of ['.env.local', '.env']) {
  const p = join(root, f);
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.wav': 'audio/wav' };
const PORT = Number(process.env.PORT || 3000);

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    try {
      if (url.pathname.startsWith('/api/')) {
        const name = url.pathname.slice(5).replace(/[^a-z0-9-]/gi, '');
        const file = join(root, 'api', `${name}.js`);
        if (!existsSync(file)) { res.writeHead(404).end('Not found'); return; }
        const mod = await import(pathToFileURL(file).href);
        const handler = mod[req.method];
        if (!handler) { res.writeHead(405).end('Method not allowed'); return; }
        const ac = new AbortController();
        res.on('close', () => { if (!res.writableFinished) ac.abort(); });
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
        if (!headers.has('x-forwarded-for')) headers.set('x-forwarded-for', req.socket.remoteAddress || '127.0.0.1');
        const hasBody = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
        const request = new Request(url, { method: req.method, headers, body: hasBody ? Readable.toWeb(req) : undefined, duplex: 'half', signal: ac.signal });
        const response = await handler(request);
        res.writeHead(response.status, Object.fromEntries(response.headers));
        if (response.body) {
          for await (const chunk of response.body) res.write(chunk);
        }
        res.end();
        return;
      }
      let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
      if (p.endsWith('/')) p += 'index.html';
      let file = join(root, 'public', p);
      if (!existsSync(file) && existsSync(file + '.html')) file += '.html';
      const st = await stat(file).catch(() => null);
      if (!st || !st.isFile()) { res.writeHead(404).end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(await readFile(file));
    } catch (e) {
      console.error(e);
      if (!res.headersSent) res.writeHead(500);
      res.end('Server error');
    }
  })
  .listen(PORT, () => {
    console.log(`Voice AI Guide dev server: http://localhost:${PORT}  (demo: /demo.html)`);
    console.log(process.env.SARVAM_API_KEY ? 'Sarvam key loaded: live mode' : 'No SARVAM_API_KEY: development mode (voice disabled, clearly labelled)');
  });
