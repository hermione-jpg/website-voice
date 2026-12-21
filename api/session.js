// POST /api/session -> issues a signed 5-minute session token after checking
// the kill switch, monthly budget, per-IP rate limit and concurrent sessions.
import { cfg, devMode, GREETINGS, LANG_CODES } from '../lib/config.js';
import { guard, json, errorResponse, clientIpHash } from '../lib/http.js';
import { issueToken, newSessionPayload } from '../lib/session.js';
import { incr, activeAdd, activeCount } from '../lib/store.js';
import { assertBudget, record } from '../lib/usage.js';

export const POST = guard(async (request) => {
  if (devMode) {
    return errorResponse(request, 'development_mode', 'Development mode: no Sarvam API key is configured on the server', 503);
  }
  await assertBudget();

  const body = await request.json().catch(() => ({}));
  const lang = LANG_CODES.has(body.lang) ? body.lang : 'en-IN';

  const hour = Math.floor(Date.now() / 3600000);
  const perIp = await incr(`vai:ip:${clientIpHash(request)}:${hour}`, 1, 3700);
  if (perIp > cfg.sessionsPerIpPerHour) {
    return errorResponse(request, 'rate_limited', 'You have started many conversations recently. Please try again later.', 429);
  }
  if ((await activeCount()) >= cfg.maxConcurrent) {
    return errorResponse(request, 'busy', 'The guide is busy right now. Please try again in a minute.', 503);
  }

  const payload = newSessionPayload(request);
  await activeAdd(payload.sid, cfg.sessionSeconds + 20);
  await record('sessions', 1);

  return json(request, {
    token: issueToken(payload),
    sessionId: payload.sid,
    expiresAt: payload.exp * 1000,
    maxSeconds: cfg.sessionSeconds,
    inactivitySeconds: cfg.inactivitySeconds,
    greeting: GREETINGS[lang],
    lang,
  });
});

export const OPTIONS = POST;
