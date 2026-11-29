import { db } from '../db/database';
import { compareExpenses } from '../db/expenses';
import { nowTimestamp } from '../date/nepali-date';
import type { Expense } from '../types';
import { normalizeRecord, validateExpenseRecord } from '../validation/expense';

export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

export interface Backup { app: 'Exp'; backupVersion: number; createdAt: string; expenses: Expense[] }

export function buildBackup(expenses: Expense[]): Backup {
  return { app: 'Exp', backupVersion: BACKUP_VERSION, createdAt: nowTimestamp(), expenses: [...expenses].sort(compareExpenses) };
}

export const backupFilename = (today: string) => `exp-backup-${today}.json`;

export interface ParsedBackup {
  valid: Expense[];
  invalid: { index: number; reason: string }[];
  createdAt?: string;
}

export type ParseResult = { ok: true; backup: ParsedBackup } | { ok: false; error: string };

/** Parse + validate untrusted backup text. Never touches the database. */
export function parseBackup(text: string): ParseResult {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, error: 'This file is too large to be an Exp backup.' };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'This is not an Exp backup file.' };
  const d = data as Record<string, unknown>;
  if (d.app !== 'Exp' || !Array.isArray(d.expenses)) return { ok: false, error: 'This is not an Exp backup file.' };
  if (typeof d.backupVersion !== 'number' || d.backupVersion > BACKUP_VERSION || d.backupVersion < 1)
    return { ok: false, error: `Unsupported backup version (${String(d.backupVersion)}). Update the app and try again.` };

  const valid: Expense[] = [];
  const invalid: ParsedBackup['invalid'] = [];
  const seen = new Set<string>();
  d.expenses.forEach((r, index) => {
    const err = validateExpenseRecord(r);
    if (err) return invalid.push({ index, reason: err });
    const e = normalizeRecord(r as Record<string, unknown>);
    if (seen.has(e.id)) return invalid.push({ index, reason: 'duplicate id in backup' });
    seen.add(e.id);
    valid.push(e);
  });
  return { ok: true, backup: { valid, invalid, createdAt: typeof d.createdAt === 'string' ? d.createdAt : undefined } };
}

const sameContent = (a: Expense, b: Expense) =>
  a.title === b.title && a.amountPaisa === b.amountPaisa && a.paymentMethod === b.paymentMethod &&
  a.date === b.date && (a.time ?? '') === (b.time ?? '') && a.createdAt === b.createdAt && a.updatedAt === b.updatedAt;

export interface MergeReport { imported: number; duplicates: number; conflicts: number }

export function planMerge(existing: Map<string, Expense>, incoming: Expense[]) {
  const toAdd: Expense[] = [];
  let duplicates = 0, conflicts = 0;
  for (const e of incoming) {
    const old = existing.get(e.id);
    if (!old) toAdd.push(e);
    else if (sameContent(old, e)) duplicates++;
    else conflicts++;
  }
  return { toAdd, report: { imported: toAdd.length, duplicates, conflicts } satisfies MergeReport };
}

/** Atomic: either every record is written or none. */
export async function restoreReplace(expenses: Expense[]) {
  await db.transaction('rw', db.expenses, async () => {
    await db.expenses.clear();
    await db.expenses.bulkAdd(expenses);
  });
}

export async function restoreMerge(expenses: Expense[]): Promise<MergeReport> {
  return db.transaction('rw', db.expenses, async () => {
    const existing = new Map((await db.expenses.bulkGet(expenses.map((e) => e.id)))
      .filter((e): e is Expense => !!e).map((e) => [e.id, e]));
    const { toAdd, report } = planMerge(existing, expenses);
    await db.expenses.bulkAdd(toAdd);
    return report;
  });
}
