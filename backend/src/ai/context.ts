import { AsyncLocalStorage } from 'node:async_hooks';
import { config } from '../config.js';
import { repo } from '../repositories/index.js';

/** Who the current request belongs to, so AI calls can honour that user's settings and daily allowance. */
interface AiContext { userId?: string; prefersMock?: boolean }
export const aiContext = new AsyncLocalStorage<AiContext>();

// Counters live in memory: they reset at midnight UTC and when the server restarts.
let day = '';
let total = 0;
const perUser = new Map<string, number>();
let failures = 0;
let pausedUntil = 0;

/** Returns why live AI must not be used right now, or undefined when the call may go ahead. Reserves one call. */
export async function liveBlockedReason(): Promise<string | undefined> {
  const ctx = aiContext.getStore();
  if (ctx?.userId && ctx.prefersMock === undefined) ctx.prefersMock = (await repo('settings').findOne((s) => s.userId === ctx.userId))?.ai?.mode === 'mock';
  if (ctx?.prefersMock) return 'Simulated mode is selected in Settings';
  if (Date.now() < pausedUntil) return 'Live AI is temporarily unavailable';
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; total = 0; perUser.clear(); }
  const id = ctx?.userId || 'system';
  const used = perUser.get(id) || 0;
  if (used >= config.ai.dailyPerUser) return 'Daily live AI limit reached for your account';
  if (total >= config.ai.dailyTotal) return 'Daily live AI limit reached for this site';
  perUser.set(id, used + 1); total++;
  return undefined;
}
/** After three failures in a row, stop calling the provider for a minute so users are not left waiting on timeouts. */
export function recordLive(ok: boolean) {
  if (ok) { failures = 0; return; }
  if (++failures >= 3) { pausedUntil = Date.now() + 60_000; failures = 0; }
}
export function resetAiLimits() { day = ''; failures = 0; pausedUntil = 0; }
