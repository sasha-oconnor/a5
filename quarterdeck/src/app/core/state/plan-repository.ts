import { Injectable, signal } from '@angular/core';
import { type DBSchema, type IDBPDatabase, openDB } from 'idb';
import type { Plan } from '../../domain/plan';

interface QuarterdeckDB extends DBSchema {
  plans: {
    key: string;
    value: Plan;
    indexes: { 'by-term': string };
  };
  settings: {
    key: string;
    value: unknown;
  };
}

const DB_NAME = 'quarterdeck';
const DB_VERSION = 1;

/**
 * Where plans live: an IndexedDB database in this browser ("quarterdeck", v1) with a `plans`
 * store (keyed by id, indexed by term) and a small `settings` store. If IndexedDB can't open
 * (some private windows), it falls back to memory and says so through `persistent`.
 */
@Injectable({ providedIn: 'root' })
export class PlanRepository {
  /** false when plans will disappear on reload (IndexedDB unavailable). */
  readonly persistent = signal(true);

  private db: Promise<IDBPDatabase<QuarterdeckDB> | null> | null = null;
  private readonly memoryPlans = new Map<string, Plan>();
  private readonly memorySettings = new Map<string, unknown>();

  private open(): Promise<IDBPDatabase<QuarterdeckDB> | null> {
    this.db ??= (async () => {
      try {
        if (typeof indexedDB === 'undefined') throw new Error('IndexedDB unavailable');
        return await openDB<QuarterdeckDB>(DB_NAME, DB_VERSION, {
          upgrade(db, oldVersion) {
            if (oldVersion < 1) {
              const plans = db.createObjectStore('plans', { keyPath: 'id' });
              plans.createIndex('by-term', 'termKey');
              db.createObjectStore('settings');
            }
          },
        });
      } catch {
        this.persistent.set(false);
        return null;
      }
    })();
    return this.db;
  }

  async allPlans(): Promise<Plan[]> {
    const db = await this.open();
    const plans = db ? await db.getAll('plans') : [...this.memoryPlans.values()];
    return plans.filter((p) => p?.schema === 1).sort((a, b) => a.createdAt - b.createdAt);
  }

  async putPlan(plan: Plan): Promise<void> {
    const db = await this.open();
    if (db) await db.put('plans', plan);
    else this.memoryPlans.set(plan.id, structuredClone(plan));
  }

  async deletePlan(id: string): Promise<void> {
    const db = await this.open();
    if (db) await db.delete('plans', id);
    else this.memoryPlans.delete(id);
  }

  async getSetting<T>(key: string): Promise<T | undefined> {
    const db = await this.open();
    return (db ? await db.get('settings', key) : this.memorySettings.get(key)) as T | undefined;
  }

  async setSetting(key: string, value: unknown): Promise<void> {
    const db = await this.open();
    if (db) await db.put('settings', value, key);
    else this.memorySettings.set(key, value);
  }
}
