import type { Rec } from '../types.js';
import type { Repository } from './Repository.js';
import { query, ready, tableName, withTransaction } from './postgres.js';

/**
 * PostgreSQL repository: one table per collection, one row per record.
 * Predicates are JavaScript functions, so find/count read the whole collection and filter here. That is fine at
 * campus scale; add SQL-backed methods for hot paths if collections grow to many thousands of rows.
 */
export class PostgresRepository<T extends Rec = Rec> implements Repository<T> {
  private table: string;
  constructor(collection: string) { this.table = tableName(collection); }

  async all(): Promise<T[]> { return (await query(`SELECT data FROM ${this.table} ORDER BY seq`)).rows.map((r) => r.data as T); }
  async get(id: string): Promise<T | undefined> { return (await query(`SELECT data FROM ${this.table} WHERE id = $1`, [id])).rows[0]?.data as T | undefined; }
  async find(pred: (i: T) => boolean) { return (await this.all()).filter(pred); }
  async findOne(pred: (i: T) => boolean) { return (await this.all()).find(pred); }
  async count(pred?: (i: T) => boolean) {
    if (pred) return (await this.find(pred)).length;
    return Number((await query(`SELECT count(*) AS n FROM ${this.table}`)).rows[0].n);
  }
  async insert(item: T): Promise<T> {
    return (await query(`INSERT INTO ${this.table} (id, data) VALUES ($1, $2) RETURNING data`, [item.id, JSON.stringify(item)])).rows[0].data as T;
  }
  async update(id: string, patch: Partial<T>): Promise<T | undefined> {
    await ready();
    return withTransaction(async (c) => {
      // Row lock: concurrent patches to one record are merged instead of overwriting each other.
      const cur = (await c.query(`SELECT data FROM ${this.table} WHERE id = $1 FOR UPDATE`, [id])).rows[0]?.data as T | undefined;
      if (!cur) return undefined;
      return (await c.query(`UPDATE ${this.table} SET data = $2 WHERE id = $1 RETURNING data`, [id, JSON.stringify({ ...cur, ...patch, id })])).rows[0].data as T;
    });
  }
  async replace(item: T): Promise<T> {
    return (await query(`INSERT INTO ${this.table} (id, data) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data RETURNING data`, [item.id, JSON.stringify(item)])).rows[0].data as T;
  }
  async remove(id: string) { return ((await query(`DELETE FROM ${this.table} WHERE id = $1`, [id])).rowCount ?? 0) > 0; }
  async removeWhere(pred: (i: T) => boolean) {
    const ids = (await this.find(pred)).map((i) => i.id);
    return ids.length ? (await query(`DELETE FROM ${this.table} WHERE id = ANY($1)`, [ids])).rowCount ?? 0 : 0;
  }
}
