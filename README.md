# EkStep Voice AI Guide

A multilingual, real-time voice assistant for [voiceai.ekstep.org](https://voiceai.ekstep.org/), powered by Sarvam. It ships as **one script tag** for the website plus a small set of serverless API routes that run on Vercel. Zero npm dependencies.

```
Visitor's browser (voiceai.ekstep.org)                Vercel (this project)                      Sarvam
┌──────────────────────────────────────┐    HTTPS     ┌─────────────────────────────┐   HTTPS   ┌──────────────┐
│ voice-ai-guide.js (Shadow DOM)       │ ───────────▶ │ /api/session  token, limits │           │              │
│  • hero, floating, Join Us CTAs      │              │ /api/stt      ─────────────▶│──────────▶│ Saaras v4    │
│  • panel, orb, suggestions, cards    │              │ /api/chat (SSE) retrieval + │──────────▶│ Sarvam 105B  │
│  • mic capture + VAD + barge-in      │ ◀─────────── │   validated actions         │           │              │
│  • gapless audio playback            │   streamed   │ /api/tts (stream) ─────────▶│──────────▶│ Bulbul v3    │
└──────────────────────────────────────┘              │ /api/analytics /api/usage   │           └──────────────┘
                                                      │ Upstash Redis (optional)    │
                                                      └─────────────────────────────┘
```

**Docs**

- [docs/DEPLOY.md](docs/DEPLOY.md): open in Cursor, run locally, deploy to Vercel, environment variables
- [docs/INTEGRATION.md](docs/INTEGRATION.md): add it to the website (WordPress steps, hero and Join Us buttons)
- [docs/OPERATIONS.md](docs/OPERATIONS.md): budget, credits, monitoring, voice audition, updating knowledge
- [docs/TESTING.md](docs/TESTING.md): automated tests and the manual acceptance checklist

## What is in the box

| Requirement | Where |
|---|---|
| Reusable assistant component, custom SVG waveform identity | `public/voice-ai-guide.js` (web component, Shadow DOM, inherits site font) |
| Hero CTA, floating CTA, Join Us CTA, one shared instance | `<voice-ai-cta>` element, floating button, `data-vai-open` attribute |
| Responsive panel (400 to 420 px desktop, bottom sheet on mobile) | same file, CSS at the top |
| Audio-reactive orb with idle, connecting, listening, thinking, speaking, muted, error states | real mic and playback levels via `AnalyserNode`; nothing animates from fake data outside the labelled preview |
| Context-aware suggestions per section, follow-ups after the first answer | `NUDGES` in the widget, `followups` in `lib/knowledge.js` |
| Sarvam STT, LLM, TTS with streaming | `lib/providers/sarvam.js` |
| Provider-agnostic architecture (ElevenLabs later) | `lib/providers/index.js` |
| Retrieval knowledge layer with source URLs and dates | `lib/site-content.js` (synced from the website by `scripts/sync-knowledge.mjs`), `lib/knowledge.js` (curated), `lib/retrieval.js` |
| Agentic navigation: scrolls to the section being discussed while answering | `autoNavigate` in the widget, `navigate` in `lib/knowledge.js`, `pickNavigation` in `lib/retrieval.js` |
| Answers only website-related questions (scope guard) | `lib/scope.js`, Scope section in `lib/prompt.js`, `npm run redteam` |
| Validated navigation tools, no model-generated URLs or commands | `lib/actions.js` (server allowlist) plus a second host check in the widget |
| Budget, rate limits, 5-minute sessions, inactivity timeout, concurrency cap, credit exhaustion handling | `lib/usage.js`, `lib/session.js`, `api/session.js` |
| Privacy-preserving analytics | `api/analytics.js` (counters only, no content), plus a `voiceaiguide:analytics` browser event for GA4 |
| Development mode | No `SARVAM_API_KEY`: the panel shows a "Development mode" banner and voice is disabled. `?vai-preview=1` shows a labelled state preview for design review. |

## Voice pipeline and latency

1. The browser captures audio with echo cancellation and noise suppression, runs voice activity detection, and keeps a 400 ms pre-roll so first syllables are not clipped.
2. When the visitor stops (650 ms of silence) the utterance goes to `/api/stt` (Saaras v4 with EkStep keyterms).
3. `/api/chat` streams Sarvam 105B tokens over SSE. The widget splits them into sentences and requests speech for the first sentence immediately, while the rest is still generating.
4. `/api/tts` streams Bulbul audio; clips are scheduled gaplessly.
5. If the visitor speaks while the guide is talking, playback stops at once and in-flight requests are cancelled (barge-in). If they keep talking while the guide is still thinking, both parts are merged into one question.

**Measured:** with a local mock provider the client measured about 1.07 s from end of speech to first audible audio. That includes 650 ms of end-of-speech detection, so the pipeline itself adds about 0.4 s. With real Sarvam calls expect roughly **1.6 to 2.4 s**, depending on network and model latency. The `?vai-debug=1` overlay and the `latency` analytics event show real numbers per turn: measure on production before tuning.

**Getting under 1.5 s:** Vercel functions cannot hold WebSockets, so this build uses Sarvam's HTTP APIs. The next step is a small WebSocket relay (Railway, Fly.io or Render) to Sarvam's realtime STT (`/speech-to-text-realtime/ws`, saaras:v4), which returns partial transcripts while the visitor is still talking and removes most of the STT wait. The provider interface was kept narrow so this can be added without touching the widget's UI.

## Honest limitations

- I could not access the website's codebase or WordPress theme, so the integration uses a script tag and finds sections by id or heading text. Check section detection after installing (see INTEGRATION.md).
- Knowledge was taken from the public site on 14 Dec 2026. BharatVISTAAR has no published details on the site, so the guide says so rather than inventing them.
- The `?p=15` partner page on the live site shows a placeholder entry ("ANTHORPC", repeated eight times). Worth fixing on the site; the assistant ignores it.
- Voice choice: the default `priya` (Bulbul v3) was not auditioned by ear. Use `/audition.html` before launch.
- Greeting translations should be checked by native speakers.
- VoicERA was reviewed from its public description only. It is a telephony-oriented full stack; for a browser widget on Vercel, calling Sarvam directly is simpler. Reuse makes sense if EkStep later wants the same agent on a phone line.
