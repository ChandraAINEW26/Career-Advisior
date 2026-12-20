export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
export function salaryRange(s: { min: number; max: number; currency: string; inrMin?: number; inrMax?: number }) {
  if (s.currency === 'INR') return `${inr(s.min)} – ${inr(s.max)} PA`;
  const sym: Record<string, string> = { GBP: '£', EUR: '€', USD: '$', CAD: 'C$', SGD: 'S$', AUD: 'A$', AED: 'AED ' };
  const f = (n: number) => (sym[s.currency] || s.currency + ' ') + n.toLocaleString('en-US');
  return `${f(s.min)} – ${f(s.max)} PA`;
}
export const salaryInrNote = (s: { currency: string; inrMin?: number; inrMax?: number }) => (s.currency !== 'INR' && s.inrMin ? `(${inr(s.inrMin)} – ${inr(s.inrMax || 0)} equivalent)` : '');
export const fmtDate = (d: string | Date, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' }) => new Date(d).toLocaleDateString('en-IN', opts);
export const fmtTime = (d: string | Date) => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
export const fmtDateTime = (d: string | Date) => `${fmtDate(d)} · ${fmtTime(d)}`;
export function timeAgo(d: string | Date) {
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return fmtDate(d);
}
export const mmss = (sec: number) => `${String(Math.floor(Math.max(0, sec) / 60)).padStart(2, '0')}:${String(Math.floor(Math.max(0, sec) % 60)).padStart(2, '0')}`;
export const hms = (sec: number) => { const s = Math.max(0, Math.floor(sec)); return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
export const durationLabel = (sec: number) => `${Math.floor(sec / 60)} mins`;
export const gradeTone = (score: number) => (score >= 85 ? 'green' : score >= 70 ? 'blue' : 'orange') as 'green' | 'blue' | 'orange';
export const initialsOf = (name: string) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
