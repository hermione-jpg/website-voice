// GET /api/usage  (admin only: header `x-admin-token: <ADMIN_TOKEN>`)
// Returns this month's estimated spend and counters plus recent analytics.
import { cfg } from '../lib/config.js';
import { guard, json, errorResponse, monthKey } from '../lib/http.js';
import { scan, activeCount, storeKind } from '../lib/store.js';

export const GET = guard(async (request) => {
  const token = request.headers.get('x-admin-token') || '';
  if (!cfg.adminToken || token !== cfg.adminToken) return errorResponse(request, 'unauthorized', 'Admin token required', 401);
  const m = monthKey();
  const usageRaw = await scan(`vai:usage:${m}:`);
  const usage = Object.fromEntries(Object.entries(usageRaw).map(([k, v]) => [k.split(':').pop(), Number(v)]));
  const analyticsRaw = await scan(`vai:an:${m}`);
  const analytics = {};
  for (const [k, v] of Object.entries(analyticsRaw)) {
    const name = k.split(':').slice(3).join(':');
    analytics[name] = (analytics[name] || 0) + Number(v);
  }
  return json(request, {
    month: m,
    store: storeKind,
    estimatedSpendInr: Number((usage.inr || 0).toFixed(2)),
    monthlyBudgetInr: cfg.monthlyBudgetInr,
    budgetRemainingInr: Number((cfg.monthlyBudgetInr - (usage.inr || 0)).toFixed(2)),
    usage,
    conversationMinutes: Number(((usage.conversation_seconds || 0) / 60).toFixed(1)),
    activeSessions: await activeCount(),
    analytics,
    note: 'Costs are estimates from configured prices. Check the Sarvam dashboard (indus.sarvam.ai) for actual credit balance.',
  });
});

export const OPTIONS = GET;
