// Signed, short-lived session tokens plus per-session limits.
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { cfg } from './config.js';
import { HttpError, clientIpHash } from './http.js';
import { incr, get, set } from './store.js';

const b64u = (s) => Buffer.from(s).toString('base64url');

export function issueToken(payload) {
  const body = b64u(JSON.stringify(payload));
  const sig = createHmac('sha256', cfg.sessionSecret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function newSessionPayload(request) {
  const iat = Math.floor(Date.now() / 1000);
  return { sid: randomUUID(), iat, exp: iat + cfg.sessionSeconds + 20, ip: clientIpHash(request) };
}

export function readToken(request) {
  const auth = request.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const [body, sig] = token.split('.');
  if (!body || !sig) throw new HttpError(401, 'no_session', 'Start a conversation first');
  const expected = createHmac('sha256', cfg.sessionSecret).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new HttpError(401, 'bad_session', 'Invalid session');
  const p = JSON.parse(Buffer.from(body, 'base64url').toString());
  if (p.exp < Date.now() / 1000) throw new HttpError(401, 'session_expired', 'This conversation reached its time limit');
  if (p.ip !== clientIpHash(request)) throw new HttpError(401, 'bad_session', 'Session does not match this client');
  return p;
}

/** Per-session request rate limit and turn cap. */
export async function checkSessionRate(sid, kind) {
  if (await get(`vai:ended:${sid}`)) throw new HttpError(401, 'session_expired', 'This conversation has ended');
  const minute = Math.floor(Date.now() / 60000);
  const n = await incr(`vai:rl:${sid}:${minute}`, 1, 120);
  if (n > cfg.requestsPerSessionPerMinute) throw new HttpError(429, 'rate_limited', 'Too many requests, please slow down');
  if (kind === 'turn') {
    const turns = await incr(`vai:turns:${sid}`, 1, cfg.sessionSeconds + 120);
    if (turns > cfg.maxTurns) throw new HttpError(429, 'turn_limit', 'This conversation reached its limit');
  }
}

/** Ends a session server-side so its token stops working (used by the scope guard). */
export async function endSession(sid) {
  await set(`vai:ended:${sid}`, 1, cfg.sessionSeconds + 120);
}
