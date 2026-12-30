import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

// Each test file gets an isolated writable copy of the seed data.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'career-test-'));
for (const f of fs.readdirSync(path.join(root, 'data', 'seed'))) fs.copyFileSync(path.join(root, 'data', 'seed', f), path.join(tmp, f));
process.env.DATA_DIR = tmp;
process.env.NODE_ENV = 'test';
// Never let tests reach the DATABASE_URL in .env. Set TEST_DATABASE_URL to run the suite on a throwaway PostgreSQL
// database: its public schema is DROPPED before every test file.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || '';
if (process.env.TEST_DATABASE_URL) {
  const c = new pg.Client({ connectionString: process.env.TEST_DATABASE_URL });
  await c.connect();
  await c.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await c.end();
}
process.env.JWT_SECRET = 'test-secret';
process.env.RATE_LIMIT_MAX = '100000';
process.env.RATE_LIMIT_AUTH_MAX = '100000';
process.env.AI_MODE = 'mock';
process.env.ADZUNA_APP_ID = '';
process.env.ADZUNA_APP_KEY = '';
