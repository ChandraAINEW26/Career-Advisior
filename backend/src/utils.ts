import crypto from 'node:crypto';

export const newId = (prefix: string) => `${prefix}_${crypto.randomBytes(5).toString('hex')}`;
export const nowIso = () => new Date().toISOString();
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
export const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const round = (n: number, d = 0) => { const f = 10 ** d; return Math.round(n * f) / f; };
export const uniq = <T,>(xs: T[]) => [...new Set(xs)];
export function paginate<T>(items: T[], page = 1, pageSize = 10) {
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const p = clamp(page, 1, pages);
  return { items: items.slice((p - 1) * pageSize, p * pageSize), page: p, pageSize, total, pages };
}
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);
