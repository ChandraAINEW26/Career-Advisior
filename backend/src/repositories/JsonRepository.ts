import fs from 'node:fs';
import path from 'node:path';
import type { Rec } from '../types.js';
import type { Repository } from './Repository.js';

/** File-backed repository: in-memory cache + atomic (tmp + rename) write-through persistence. */
export class JsonRepository<T extends Rec = Rec> implements Repository<T> {
  private items: T[] = [];
  private loaded = false;
  constructor(private file: string, private seedFile?: string) {}

  private load() {
    if (this.loaded) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    if (!fs.existsSync(this.file)) {
      if (this.seedFile && fs.existsSync(this.seedFile)) fs.copyFileSync(this.seedFile, this.file);
      else fs.writeFileSync(this.file, '[]\n');
    }
    this.items = JSON.parse(fs.readFileSync(this.file, 'utf8')) as T[];
    this.loaded = true;
  }
  private persist() {
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.items, null, 2));
    fs.renameSync(tmp, this.file);
  }
  private clone<X>(x: X): X { return structuredClone(x); }

  async all() { this.load(); return this.clone(this.items); }
  async get(id: string) { this.load(); const f = this.items.find((i) => i.id === id); return f ? this.clone(f) : undefined; }
  async find(pred: (i: T) => boolean) { this.load(); return this.clone(this.items.filter(pred)); }
  async findOne(pred: (i: T) => boolean) { this.load(); const f = this.items.find(pred); return f ? this.clone(f) : undefined; }
  async count(pred?: (i: T) => boolean) { this.load(); return pred ? this.items.filter(pred).length : this.items.length; }
  async insert(item: T) { this.load(); this.items.push(this.clone(item)); this.persist(); return this.clone(item); }
  async update(id: string, patch: Partial<T>) {
    this.load();
    const i = this.items.findIndex((x) => x.id === id);
    if (i < 0) return undefined;
    this.items[i] = { ...this.items[i], ...this.clone(patch), id };
    this.persist();
    return this.clone(this.items[i]);
  }
  async replace(item: T) {
    this.load();
    const i = this.items.findIndex((x) => x.id === item.id);
    if (i < 0) this.items.push(this.clone(item)); else this.items[i] = this.clone(item);
    this.persist();
    return this.clone(item);
  }
  async remove(id: string) {
    this.load();
    const n = this.items.length;
    this.items = this.items.filter((x) => x.id !== id);
    if (this.items.length !== n) this.persist();
    return this.items.length !== n;
  }
  async removeWhere(pred: (i: T) => boolean) {
    this.load();
    const n = this.items.length;
    this.items = this.items.filter((x) => !pred(x));
    if (this.items.length !== n) this.persist();
    return n - this.items.length;
  }
}
