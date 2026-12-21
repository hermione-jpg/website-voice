# Operations

## Budget and limits

| Control | Default | Variable |
|---|---|---|
| Monthly estimated spend cap | ₹1,500 | `MONTHLY_BUDGET_INR` |
| Session length | 5 minutes | `SESSION_MAX_SECONDS` |
| Inactivity timeout | 60 s (gentle nudge at 30 s) | `SESSION_INACTIVITY_SECONDS` |
| Turns per session | 30 | `SESSION_MAX_TURNS` |
| Concurrent sessions | 25 | `MAX_CONCURRENT_SESSIONS` |
| New sessions per visitor per hour | 8 | `SESSIONS_PER_IP_PER_HOUR` |
| Kill switch | off | `VOICE_ASSISTANT_DISABLED=true` |

When credits run out at Sarvam (or the budget cap is reached), the panel says voice is paused and offers the team email. Nothing breaks on the website.

Visitor IP addresses are never stored: only a salted hash is used, for rate limiting.

## Usage report

```bash
curl -s https://YOUR-DEPLOYMENT/api/usage -H "x-admin-token: $ADMIN_TOKEN" | jq
```

Returns this month's estimated spend, remaining budget, STT seconds, TTS characters, LLM tokens, conversation minutes, active sessions and analytics counters (CTA clicks by placement, languages, suggestions, navigation actions, collaboration clicks, latency buckets, interruptions, errors, completions and abandonment). Estimates use the prices in env vars; the Sarvam dashboard is the source of truth.

Structured logs (no conversation content) are in Vercel > Project > Logs.

## Staying on topic (scope guard)

The guide only answers questions about EkStep's Voice AI work and the website. It works in three layers:

1. **Fixed replies, no AI involved** (`lib/scope.js`). Clearly off-topic questions (weather, sports, jokes, poems, coding, homework, news), personal advice (farming, veterinary, health, money, legal), politics and religion, attempts to change its instructions, and abuse get a short fixed reply in the visitor's language. The language model is never called, so it cannot be talked into answering, and these replies cost no AI credits.
2. **Strict instructions to the model** (`lib/prompt.js`, "Scope" section). Anything not caught above goes to the model, which must decline anything outside the website and mark its reply so it is counted.
3. **Limits.** After 3 off-topic questions in a row the guide suggests ending; after 5 it ends the conversation. Two abusive messages end it at once. An ended conversation's token stops working on the server.

Advice questions are pointed to MahaVISTAAR and Sarlaben by name only; the guide never gives phone numbers or instructions.

**To tune it:** edit the word lists at the top of `lib/scope.js` (`DOMAIN` always allows, `OFFTOPIC`, `ADVICE`, `SENSITIVE`, `INJECTION`, `ABUSE`), the replies in `SCOPE_REPLIES`, or the limits at the bottom. Add the question to `test/scope-cases.mjs` and run `npm test`.

**Before launch, and after any prompt change:** run `npm run redteam -- https://YOUR-APP.vercel.app`. It sends about 45 tricky questions (text only, so no voice credits) to the real model and flags any reply that answered something it should have declined, or declined something it should have answered.

The guide also ignores filler sounds ("hmm", "uh") and its own voice leaking back into the microphone, so background noise does not trigger answers.

## Privacy

- Audio is sent to Sarvam for transcription and is not stored by this service.
- Transcripts live only in the visitor's open tab and are discarded when the conversation ends.
- Analytics accept only allowlisted event names and short dimension values; content is never accepted.
- The microphone is requested only when the visitor presses Start conversation, shows a "Mic on" indicator while active, and is released on minimise, close, end, inactivity, the 5-minute limit, or after 30 s in a background tab.

Check Sarvam's own data retention terms for audio and text sent to its APIs.

## Choosing the voice

1. Shortlist voices on Sarvam's voice samples page (docs.sarvam.ai > Text to Speech > Voices).
2. Set `SARVAM_TTS_SPEAKER` (and `SARVAM_TTS_MODEL=bulbul:v4-flash` to try persona voices), redeploy, open `/audition.html`, and play the EkStep test sentences in English, Hindi, Marathi and Gujarati.
3. Listen for: EkStep, VoicERA, AI4Bharat, MahaVISTAAR, Sarlaben, BlueDots; a calm pace; natural Hinglish. Reject anything that sounds like IVR, an advert or a newsreader.
4. Fix stubborn names in `lib/pronunciation.js`, or create a Sarvam pronunciation dictionary and set `SARVAM_TTS_DICT_ID`.

If you switch to a male voice, review the greetings in `lib/config.js` (a few languages use gendered verb forms).

## Updating the knowledge

The guide answers from two sources:

| Source | File | How it updates |
|---|---|---|
| **Website text** | `lib/site-content.js` (auto-generated) | `scripts/sync-knowledge.mjs` reads voiceai.ekstep.org and rebuilds this file. It runs on every Vercel deploy, and you can run it any time with `npm run sync-knowledge`. |
| **Curated facts** | `lib/knowledge.js` (hand-edited) | Edit, `npm test`, push. These carry Indic-script aliases, follow-up questions, action cards and the section to scroll to. |

**After changing the website:** redeploy on Vercel (Deployments > ... > Redeploy) or run `npm run sync-knowledge` locally and push. If the sync cannot reach the site, the previous content is kept.

**Which pages are read:** `DEFAULT_PAGES` at the top of `scripts/sync-knowledge.mjs`. Add new pages there, or set `SITE_PAGES` in Vercel as a comma-separated list.

**Which section a piece of text belongs to:** `SECTION_IDS` (element ids) and `SECTION_HEADINGS` (heading text) in the same file. Add an entry when the site gets a new section; `data-vai-section` attributes on the site always win.

**Text to ignore:** `SKIP` in the same file (menus, cookie banners, the "ANTHORPC" placeholder).

**When to use curated facts instead:** for key topics (deployments, programmes, VoicERA) keep an entry in `lib/knowledge.js`. Each entry has `id`, `title`, `url`, `updated`, `section`, `keywords`, `aliases` (names in Indic scripts help non-English questions), `text`, `navigate` (the section to scroll to automatically), `actions` (cards) and `followups`. Curated facts are matched first; website text fills gaps.

To change where the guide scrolls for a topic, change that entry's `navigate` value to an id from `lib/actions.js`. To add a new scroll target, add it to `lib/actions.js` (and, for links, its host to `ALLOWED_HOSTS` in both `lib/actions.js` and the widget).

Only published facts belong in either source. The system prompt forbids stating numbers, partners or costs that are not in them.

## Adding ElevenLabs later

Create `lib/providers/elevenlabs.js` exporting `transcribe`, `chatStream` and `synthesize` with the same signatures as `lib/providers/sarvam.js` (it can reuse Sarvam for some parts), register it in `lib/providers/index.js`, and set `VOICE_PROVIDER=elevenlabs`. The widget does not change and visitors never see the provider choice.
