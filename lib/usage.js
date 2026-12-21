// Usage and cost tracking against a monthly budget. Costs are estimates using
// the prices in config; Sarvam's dashboard remains the source of truth.
import { cfg } from './config.js';
import { incr, get } from './store.js';
import { HttpError, monthKey } from './http.js';

const TTL = 60 * 60 * 24 * 100; // keep ~3 months of counters

export async function record(kind, units) {
  const m = monthKey();
  let inr = 0;
  if (kind === 'stt_seconds') inr = (units / 3600) * cfg.price.sttPerHour;
  if (kind === 'tts_chars') inr = (units / 10000) * cfg.price.ttsPer10kChars;
  if (kind === 'llm_in_tokens') inr = (units / 1e6) * cfg.price.llmInPerMTok;
  if (kind === 'llm_out_tokens') inr = (units / 1e6) * cfg.price.llmOutPerMTok;
  await Promise.all([
    incr(`vai:usage:${m}:${kind}`, units, TTL),
    inr ? incr(`vai:usage:${m}:inr`, Number(inr.toFixed(5)), TTL) : null,
  ]);
  return inr;
}

export async function spentThisMonth() {
  return Number((await get(`vai:usage:${monthKey()}:inr`)) || 0);
}

export async function assertBudget() {
  if (cfg.killSwitch) throw new HttpError(503, 'disabled', 'The voice assistant is paused right now');
  const spent = await spentThisMonth();
  if (spent >= cfg.monthlyBudgetInr) throw new HttpError(503, 'budget_exhausted', 'The voice assistant has reached its monthly limit');
}

/** Very rough token estimate for providers that do not return usage. */
export const estimateTokens = (s) => Math.ceil((s || '').length / 3.5);
