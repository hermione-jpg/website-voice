# Deploy with Cursor and Vercel

## 1. Open the project in Cursor

1. Unzip `ekstep-voice-ai-guide.zip`.
2. In Cursor: **File > Open Folder** and pick the `ekstep-voice-ai-guide` folder.
3. Open the terminal in Cursor (**View > Terminal**). You need Node.js 20 or newer (`node -v`).

There is nothing to install: the project has no npm dependencies.

## 2. Run it locally

```bash
cp .env.example .env.local      # then paste your SARVAM_API_KEY and a SESSION_SECRET
npm run dev
```

Open:

- http://localhost:3000/demo.html (design review page with the assistant)
- http://localhost:3000/demo.html?vai-debug=1 (shows per-turn latency)
- http://localhost:3000/demo.html?vai-preview=1 (labelled state preview for designers)
- http://localhost:3000/audition.html (voice audition)

Without `SARVAM_API_KEY` the panel shows a **Development mode** banner and voice is disabled. That is intentional.

Microphones only work on `https://` or `localhost`.

## 3. Put it on GitHub (recommended)

```bash
git init && git add . && git commit -m "Voice AI Guide"
```

Create an empty repo on GitHub (for example `ekstep/voice-ai-guide`) and push. `.env.local` is git-ignored, so the key never leaves your machine.

## 4. Deploy on Vercel

1. Go to https://vercel.com/new and import the GitHub repo.
2. **Framework preset:** Other. Leave Build Command empty and Output Directory as `public` (already set in `vercel.json`).
3. Add environment variables (Settings > Environment Variables), at minimum:

| Variable | Value |
|---|---|
| `SARVAM_API_KEY` | from https://indus.sarvam.ai |
| `SESSION_SECRET` | 64 random hex characters |
| `ALLOWED_ORIGINS` | `https://voiceai.ekstep.org,https://www.voiceai.ekstep.org` |
| `ADMIN_TOKEN` | any long random string |
| `MONTHLY_BUDGET_INR` | for example `1500` |

4. **Add Upstash Redis** (strongly recommended): Vercel dashboard > Storage / Marketplace > Upstash for Redis > Connect to this project. It adds the REST URL and token automatically. Without it, limits are tracked per serverless instance only.
5. Deploy. The functions run in Mumbai (`bom1`, set in `vercel.json`) to keep latency low for Indian visitors.
6. Check `https://YOUR-PROJECT.vercel.app/api/health`. It should say `"mode":"live"` and `"store":"upstash"`.

Optional: add a custom domain such as `voice.ekstep.org` under Settings > Domains, then use that domain in the website script tag.

### Deploy from the terminal instead

```bash
npm i -g vercel
vercel           # first time: link the project
vercel env add SARVAM_API_KEY production   # repeat for each variable
vercel --prod
```

## 5. Verify your Sarvam credits

Sarvam's dashboard is at https://indus.sarvam.ai, and its docs describe credits as universal across all APIs. To confirm the 5,000 Indus credits work for developer API usage:

1. Sign in to https://indus.sarvam.ai with the account that holds the credits.
2. Open **Billing** and confirm the balance, then **API keys** and create a key in the same account.
3. Run one test call:

```bash
curl -s -X POST https://api.sarvam.ai/text-to-speech \
  -H "api-subscription-key: $SARVAM_API_KEY" -H "Content-Type: application/json" \
  -d '{"text":"Namaste from EkStep","target_language_code":"hi-IN","model":"bulbul:v3","speaker":"priya"}' | head -c 120
```

4. Refresh Billing: the balance should drop slightly. If it does not, the credits sit in a different account or plan; ask Sarvam support (developer@sarvam.ai).

## 6. Rough cost per conversation

Using list prices (STT ₹30 per hour, Bulbul v3 ₹30 per 10,000 characters, Sarvam 105B input and output tokens), a full 5-minute conversation with about 10 exchanges costs roughly ₹6 to ₹9, mostly speech synthesis. 5,000 credits is therefore around 550 to 800 full-length conversations, more in practice since most are shorter. `GET /api/usage` shows the running estimate; the Sarvam dashboard is the source of truth.

## Updating

Edit, commit and push: Vercel redeploys automatically. The website picks up the new script within 5 minutes (cache header in `vercel.json`).
