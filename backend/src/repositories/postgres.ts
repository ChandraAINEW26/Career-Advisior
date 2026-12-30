import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { config } from '../config.js';
import { logger } from '../logger.js';

let pool: pg.Pool | undefined;
let readyPromise: Promise<void> | undefined;

function getPool() {
  if (!pool) {
    // Render's internal URL is plain TCP on a private network; its external URL (*.render.com) requires TLS.
    const external = new URL(config.databaseUrl).hostname.endsWith('.render.com');
    pool = new pg.Pool({ connectionString: config.databaseUrl, max: config.databasePoolMax, connectionTimeoutMillis: 10_000, ...(external || config.databaseSsl ? { ssl: true } : {}) });
    // Idle clients can be dropped when the database restarts; without a handler that would crash the process.
    pool.on('error', (e) => logger.error('Postgres idle client error', { error: e.message }));
  }
  return pool;
}

/** jobApplications -> "job_applications". Names come from a fixed list in code, never from user input. */
export const tableName = (collection: string) => `"${collection.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}"`;

/** Creates tables and loads each collection's seed file exactly once. Safe to run on every boot and from overlapping deploys. */
async function migrate(seeded: readonly string[], runtimeOnly: readonly string[]) {
  await withTransaction(async (c) => {
    await c.query('SELECT pg_advisory_xact_lock(724001)');
    await c.query('CREATE TABLE IF NOT EXISTS app_seeded_collections (name text PRIMARY KEY, seeded_at timestamptz NOT NULL DEFAULT now())');
    await c.query('CREATE TABLE IF NOT EXISTS app_files (name text PRIMARY KEY, content bytea NOT NULL, created_at timestamptz NOT NULL DEFAULT now())');
    // "json" (not "jsonb") keeps object key order, which some screens rely on for display order.
    for (const n of [...seeded, ...runtimeOnly]) await c.query(`CREATE TABLE IF NOT EXISTS ${tableName(n)} (id text PRIMARY KEY, seq bigint GENERATED ALWAYS AS IDENTITY, data json NOT NULL)`);
    const done = new Set((await c.query('SELECT name FROM app_seeded_collections')).rows.map((r) => r.name));
    for (const n of seeded) {
      if (done.has(n)) continue;
      const file = path.join(config.seedDir, `${n}.json`);
      if (fs.existsSync(file)) {
        await c.query(`INSERT INTO ${tableName(n)} (id, data) SELECT e.value->>'id', e.value FROM json_array_elements($1::json) WITH ORDINALITY AS e(value, n) ORDER BY e.n ON CONFLICT (id) DO NOTHING`, [fs.readFileSync(file, 'utf8')]);
      }
      await c.query('INSERT INTO app_seeded_collections (name) VALUES ($1)', [n]);
    }
  });
}

let collections: { seeded: readonly string[]; runtimeOnly: readonly string[] } = { seeded: [], runtimeOnly: [] };
export function registerCollections(seeded: readonly string[], runtimeOnly: readonly string[]) { collections = { seeded, runtimeOnly }; }

/** Resolves once the schema exists. A failed attempt is not cached, so the next call retries. */
export function ready(): Promise<void> {
  readyPromise ??= migrate(collections.seeded, collections.runtimeOnly).catch((e) => { readyPromise = undefined; throw e; });
  return readyPromise;
}

export async function query(text: string, params: unknown[] = []) {
  await ready();
  return getPool().query(text, params);
}

export async function withTransaction<R>(fn: (c: pg.PoolClient) => Promise<R>): Promise<R> {
  const c = await getPool().connect();
  try {
    await c.query('BEGIN');
    const r = await fn(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => undefined);
    throw e;
  } finally { c.release(); }
}
