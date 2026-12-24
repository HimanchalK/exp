import { MAX_AD, MIN_AD, isValidISODate } from '../date/nepali-date';
import { MAX_PAISA } from '../money/npr';
import type { Expense, ExpenseInput } from '../types';

export type FieldErrors = Partial<Record<'title' | 'amount' | 'paymentMethod' | 'date' | 'time', string>>;

export const MAX_TITLE = 120;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

export function dateError(date: string): string | undefined {
  if (!date) return 'Choose a date.';
  if (!isValidISODate(date)) return 'That date does not exist.';
  if (date < MIN_AD || date > MAX_AD) return 'Nepali dates are only supported from April 1918 to April 2044.';
}

export function validateExpenseInput(x: ExpenseInput): FieldErrors {
  const e: FieldErrors = {};
  const title = typeof x.title === 'string' ? x.title.trim() : '';
  if (!title) e.title = 'Enter a title.';
  else if (title.length > MAX_TITLE) e.title = `Keep the title under ${MAX_TITLE} characters.`;
  if (!Number.isSafeInteger(x.amountPaisa) || x.amountPaisa <= 0 || x.amountPaisa > MAX_PAISA) e.amount = 'Enter an amount greater than zero.';
  if (x.paymentMethod !== 'online' && x.paymentMethod !== 'offline') e.paymentMethod = 'Choose Online or Offline.';
  const d = typeof x.date === 'string' ? dateError(x.date) : 'Choose a date.';
  if (d) e.date = d;
  if (x.time !== undefined && (typeof x.time !== 'string' || !TIME_RE.test(x.time))) e.time = 'Enter a valid time.';
  return e;
}

/** Strict check of a full stored record (used for backup import). Returns an error or null. */
export function validateExpenseRecord(r: unknown): string | null {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return 'not an object';
  const x = r as Record<string, unknown>;
  if (typeof x.id !== 'string' || !x.id.trim() || x.id.length > 100) return 'missing or invalid id';
  const errs = validateExpenseInput({
    title: x.title as string,
    amountPaisa: x.amountPaisa as number,
    paymentMethod: x.paymentMethod as Expense['paymentMethod'],
    date: x.date as string,
    time: x.time === null || x.time === '' ? undefined : (x.time as string),
  });
  const first = Object.entries(errs)[0];
  if (first) return `${first[0]}: ${first[1]}`;
  if (typeof x.createdAt !== 'string' || !TS_RE.test(x.createdAt)) return 'invalid createdAt';
  if (typeof x.updatedAt !== 'string' || !TS_RE.test(x.updatedAt)) return 'invalid updatedAt';
  return null;
}

/** Keep only known fields, normalized. Call after validateExpenseRecord passes. */
export function normalizeRecord(x: Record<string, unknown>): Expense {
  const e: Expense = {
    id: x.id as string,
    title: (x.title as string).trim(),
    amountPaisa: x.amountPaisa as number,
    paymentMethod: x.paymentMethod as Expense['paymentMethod'],
    date: x.date as string,
    createdAt: x.createdAt as string,
    updatedAt: x.updatedAt as string,
  };
  if (typeof x.time === 'string' && x.time) e.time = x.time;
  return e;
}
