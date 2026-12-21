import { cfg, devMode, LANGUAGES } from '../lib/config.js';
import { guard, json } from '../lib/http.js';
import { storeKind } from '../lib/store.js';

export const GET = guard(async (request) =>
  json(request, {
    ok: true,
    mode: devMode ? 'development' : cfg.killSwitch ? 'paused' : 'live',
    provider: cfg.provider,
    models: { stt: cfg.sttModel, llm: cfg.llmModel, tts: cfg.ttsModel, speaker: cfg.ttsSpeaker },
    languages: LANGUAGES,
    limits: { sessionSeconds: cfg.sessionSeconds, inactivitySeconds: cfg.inactivitySeconds },
    store: storeKind,
  })
);

export const OPTIONS = GET;
