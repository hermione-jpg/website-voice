// POST /api/end -> frees the concurrent-session slot and records minutes used.
import { guard, json } from '../lib/http.js';
import { readToken } from '../lib/session.js';
import { activeRemove } from '../lib/store.js';
import { record } from '../lib/usage.js';

export const POST = guard(async (request) => {
  let s;
  try {
    s = readToken(request);
  } catch {
    return json(request, { ok: true }); // already expired: nothing to free
  }
  await activeRemove(s.sid);
  const seconds = Math.min(Math.max(0, Math.round(Date.now() / 1000 - s.iat)), 3600);
  await record('conversation_seconds', seconds);
  return json(request, { ok: true });
});

export const OPTIONS = POST;
