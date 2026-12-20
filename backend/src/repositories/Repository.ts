import type { Rec } from '../types.js';

/**
 * Storage-agnostic repository contract. The JSON implementation below can be swapped for a
 * PostgreSQL implementation (same interface) without touching services or routes.
 */
export interface Repository<T extends Rec = Rec> {
  all(): Promise<T[]>;
  get(id: string): Promise<T | undefined>;
  find(pred: (item: T) => boolean): Promise<T[]>;
  findOne(pred: (item: T) => boolean): Promise<T | undefined>;
  count(pred?: (item: T) => boolean): Promise<number>;
  insert(item: T): Promise<T>;
  update(id: string, patch: Partial<T>): Promise<T | undefined>;
  replace(item: T): Promise<T>;
  remove(id: string): Promise<boolean>;
  removeWhere(pred: (item: T) => boolean): Promise<number>;
}
