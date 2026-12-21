// Tiny key-value store. Uses Upstash Redis over REST when configured (works on
// Vercel's serverless instances), otherwise an in-memory map for local dev.
// In-memory limits are per instance only; configure Upstash for production.
import { cfg } from './config.js';

const useRedis = Boolean(cfg.upstashUrl && cfg.upstashToken);
export const storeKind = useRedis ? 'upstash' : 'memory';

async function redis(cmd) {
  const r = await fetch(cfg.upstashUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.upstashToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('store: ' + (j.error || r.status));
  return j.result;
}

// ---- in-memory fallback ----
const mem = globalThis.__vaiMem || (globalThis.__vaiMem = { kv: new Map(), z: new Map() });
const now = () => Date.now();
function memGet(k) {
  const e = mem.kv.get(k);
  if (!e) return null;
  if (e.exp && e.exp < now()) { mem.kv.delete(k); return null; }
  return e.v;
}

export async function incr(key, by = 1, ttlSec = 0) {
  if (useRedis) {
    const v = await redis(['INCRBYFLOAT', key, String(by)]);
    // Set the TTL only on the first increment so windows do not slide.
    if (ttlSec && Number(v) === Number(by)) await redis(['EXPIRE', key, String(ttlSec)]);
    return Number(v);
  }
  const cur = Number(memGet(key) || 0) + by;
  const prev = mem.kv.get(key);
  mem.kv.set(key, { v: cur, exp: prev?.exp || (ttlSec ? now() + ttlSec * 1000 : 0) });
  return cur;
}

export async function get(key) {
  if (useRedis) return redis(['GET', key]);
  return memGet(key);
}

export async function set(key, value, ttlSec = 0) {
  if (useRedis) return ttlSec ? redis(['SET', key, String(value), 'EX', String(ttlSec)]) : redis(['SET', key, String(value)]);
  mem.kv.set(key, { v: value, exp: ttlSec ? now() + ttlSec * 1000 : 0 });
}

export async function del(key) {
  if (useRedis) return redis(['DEL', key]);
  mem.kv.delete(key);
}

// Active-session tracking with a sorted set scored by expiry time.
export async function activeAdd(sid, ttlSec) {
  const exp = now() + ttlSec * 1000;
  if (useRedis) return redis(['ZADD', 'vai:active', String(exp), sid]);
  mem.z.set(sid, exp);
}
export async function activeRemove(sid) {
  if (useRedis) return redis(['ZREM', 'vai:active', sid]);
  mem.z.delete(sid);
}
export async function activeCount() {
  if (useRedis) {
    await redis(['ZREMRANGEBYSCORE', 'vai:active', '-inf', String(now())]);
    return Number(await redis(['ZCARD', 'vai:active']));
  }
  for (const [k, exp] of mem.z) if (exp < now()) mem.z.delete(k);
  return mem.z.size;
}

export async function scan(prefix) {
  // Used only by the admin usage endpoint.
  if (useRedis) {
    let cursor = '0';
    const out = {};
    do {
      const [next, keys] = await redis(['SCAN', cursor, 'MATCH', prefix + '*', 'COUNT', '200']);
      cursor = next;
      for (const k of keys) out[k] = await redis(['GET', k]);
    } while (cursor !== '0');
    return out;
  }
  const out = {};
  for (const [k] of mem.kv) if (k.startsWith(prefix)) out[k] = memGet(k);
  return out;
}
