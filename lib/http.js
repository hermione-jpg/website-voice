// HTTP helpers: CORS with an origin allowlist, JSON responses, client IP hashing.
import { createHash } from 'node:crypto';
import { cfg } from './config.js';

export function originAllowed(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true; // same-origin navigations, curl, server-to-server
  if (cfg.allowedOrigins.length === 0) return true; // not configured: allow (dev)
  if (cfg.allowedOrigins.includes(origin)) return true;
  // Same origin as the API itself (demo page served from Vercel)
  try {
    return new URL(request.url).origin === origin;
  } catch {
    return false;
  }
}

export function corsHeaders(request) {
  const origin = request.headers.get('origin');
  const h = {
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-VAI-Lang',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
  if (origin && originAllowed(request)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}

export function preflight(request) {
  return new Response(null, { status: originAllowed(request) ? 204 : 403, headers: corsHeaders(request) });
}

export function json(request, data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders(request), ...extra },
  });
}

export function errorResponse(request, code, message, status) {
  return json(request, { error: code, message }, status);
}

export function clientIpHash(request) {
  const fwd = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown';
  const ip = fwd.split(',')[0].trim();
  // Hash with the session secret so raw IPs are never stored.
  return createHash('sha256').update(cfg.sessionSecret + '|' + ip).digest('hex').slice(0, 24);
}

export function monthKey(d = new Date()) {
  return d.toISOString().slice(0, 7);
}
export function dayKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

/** Wrap a handler so unexpected exceptions become clean JSON errors. */
export function guard(fn) {
  return async (request) => {
    if (request.method === 'OPTIONS') return preflight(request);
    if (!originAllowed(request)) return errorResponse(request, 'origin_not_allowed', 'Origin not allowed', 403);
    try {
      return await fn(request);
    } catch (e) {
      console.error(JSON.stringify({ level: 'error', where: new URL(request.url).pathname, msg: String(e?.message || e) }));
      const status = e?.status || 500;
      return errorResponse(request, e?.code || 'server_error', e?.publicMessage || 'Something went wrong', status);
    }
  };
}

export class HttpError extends Error {
  constructor(status, code, publicMessage) {
    super(publicMessage);
    this.status = status;
    this.code = code;
    this.publicMessage = publicMessage;
  }
}
