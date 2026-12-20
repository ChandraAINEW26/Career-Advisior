// Adds sample users (Pavan – B.Tech, Chandra – M.C.A) to data/seed and data/runtime.
// Uses the real backend register() so profile, settings and welcome notification are created consistently.
// Usage: node scripts/add-sample-users.mjs   (run from the repo root)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const seed = path.join(root, 'data', 'seed'), runtime = path.join(root, 'data', 'runtime');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sample-users-'));
for (const f of fs.readdirSync(seed)) fs.copyFileSync(path.join(seed, f), path.join(tmp, f));

const inner = `
import { register } from './src/services/auth.service.ts';
const users = [
  { name: 'Pavan', email: 'pavan@example.com', password: 'test@1234', degree: 'B.Tech', branch: 'Computer Science (CSE)', college: 'JNTU Hyderabad', targetRole: 'Software Engineer' },
  { name: 'Chandra', email: 'chandra@example.com', password: 'test@1234', degree: 'M.C.A', branch: 'Computer Applications', college: 'Osmania University', targetRole: 'Full Stack Developer' },
];
for (const u of users) { try { await register(u); console.log('created', u.email); } catch (e) { console.log('skip', u.email, e.message); } }
`;
fs.writeFileSync(path.join(root, 'backend', '_add_users.mts'), inner.replace("./src", "./src"));
try { execFileSync('npx', ['tsx', '_add_users.mts'], { cwd: path.join(root, 'backend'), env: { ...process.env, DATA_DIR: tmp }, stdio: 'inherit' }); }
finally { fs.rmSync(path.join(root, 'backend', '_add_users.mts'), { force: true }); }

for (const f of fs.readdirSync(seed)) {
  const base = JSON.parse(fs.readFileSync(path.join(seed, f), 'utf8'));
  const next = JSON.parse(fs.readFileSync(path.join(tmp, f), 'utf8'));
  if (!Array.isArray(base)) continue;
  const have = new Set(base.map((r) => r.id));
  const added = next.filter((r) => r.id && !have.has(r.id));
  if (!added.length) continue;
  for (const dir of [seed, runtime]) {
    const p = path.join(dir, f);
    const cur = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : [];
    const ids = new Set(cur.map((r) => r.id));
    fs.writeFileSync(p, JSON.stringify([...cur, ...added.filter((r) => !ids.has(r.id))], null, 2));
  }
  console.log(`${f}: +${added.length}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
