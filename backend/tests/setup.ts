import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Each test file gets an isolated writable copy of the seed data.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'career-test-'));
for (const f of fs.readdirSync(path.join(root, 'data', 'seed'))) fs.copyFileSync(path.join(root, 'data', 'seed', f), path.join(tmp, f));
process.env.DATA_DIR = tmp;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.RATE_LIMIT_MAX = '100000';
process.env.RATE_LIMIT_AUTH_MAX = '100000';
process.env.AI_MODE = 'mock';
