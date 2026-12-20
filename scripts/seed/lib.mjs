// Shared helpers for the deterministic seed generator.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SEED_DIR = path.join(ROOT, 'data', 'seed');

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rnd = mulberry32(20260101);
export const rint = (a, b) => Math.floor(rnd() * (b - a + 1)) + a;
export const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
export function sample(arr, n) {
  const c = [...arr];
  const out = [];
  while (out.length < n && c.length) out.push(c.splice(Math.floor(rnd() * c.length), 1)[0]);
  return out;
}
export const pad = (n, w = 3) => String(n).padStart(w, '0');

// Anchor "now" so demo dates are always current relative to when the seed was generated.
export const NOW = new Date();
NOW.setSeconds(0, 0);
export function at(dayOffset, hour = 10, minute = 0) {
  const d = new Date(NOW);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}
export function monday(weekOffset = 0) {
  const d = new Date(NOW);
  const dow = (d.getDay() + 6) % 7; // Mon=0
  return -dow + weekOffset * 7; // day offset of Monday
}

export function write(name, data) {
  fs.mkdirSync(SEED_DIR, { recursive: true });
  fs.writeFileSync(path.join(SEED_DIR, `${name}.json`), JSON.stringify(data, null, 2) + '\n');
  console.log(`  ✓ ${name}.json (${Array.isArray(data) ? data.length + ' records' : 'object'})`);
}

export const initials = (name) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
