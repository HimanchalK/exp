import Dexie, { type EntityTable } from 'dexie';
import type { Expense } from '../types';

export interface Meta { key: string; value: unknown }

export const db = new Dexie('exp') as Dexie & {
  expenses: EntityTable<Expense, 'id'>;
  meta: EntityTable<Meta, 'key'>;
};

// Version from day one so future schema changes can migrate.
db.version(1).stores({
  expenses: 'id, date, [date+time], createdAt',
  meta: 'key',
});

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}
export async function setMeta(key: string, value: unknown) {
  await db.meta.put({ key, value });
}
