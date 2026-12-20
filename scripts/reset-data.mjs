#!/usr/bin/env node
// Resets the writable runtime data directory to the pristine seed state.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const seed = path.join(root, 'data', 'seed');
const runtime = path.resolve(process.env.DATA_DIR || path.join(root, 'data', 'runtime'));
fs.rmSync(runtime, { recursive: true, force: true });
fs.mkdirSync(path.join(runtime, 'uploads'), { recursive: true });
let n = 0;
for (const f of fs.readdirSync(seed).filter((f) => f.endsWith('.json'))) { fs.copyFileSync(path.join(seed, f), path.join(runtime, f)); n++; }
console.log(`Runtime data reset: ${n} collections restored from data/seed → ${path.relative(root, runtime)}`);
