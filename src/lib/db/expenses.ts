import { nowTimestamp } from '../date/nepali-date';
import type { Expense, ExpenseInput } from '../types';
import { validateExpenseInput } from '../validation/expense';
import { db } from './database';

function clean(input: ExpenseInput): ExpenseInput {
  const errs = validateExpenseInput(input);
  if (Object.keys(errs).length) throw new Error(Object.values(errs)[0]);
  const out: ExpenseInput = {
    title: input.title.trim(),
    amountPaisa: input.amountPaisa,
    paymentMethod: input.paymentMethod,
    date: input.date,
  };
  if (input.time) out.time = input.time;
  return out;
}

export async function addExpense(input: ExpenseInput): Promise<Expense> {
  const ts = nowTimestamp();
  const e: Expense = { id: crypto.randomUUID(), ...clean(input), createdAt: ts, updatedAt: ts };
  await db.expenses.add(e);
  return e;
}

export async function updateExpense(id: string, input: ExpenseInput): Promise<Expense> {
  return db.transaction('rw', db.expenses, async () => {
    const old = await db.expenses.get(id);
    if (!old) throw new Error('This expense no longer exists.');
    const e: Expense = { id, ...clean(input), createdAt: old.createdAt, updatedAt: nowTimestamp() };
    await db.expenses.put(e); // put replaces, so a cleared time is removed
    return e;
  });
}

export async function deleteExpense(id: string) {
  await db.expenses.delete(id);
}

/** Newest first: date desc, time desc (no time sorts last within a day), createdAt desc. */
export function compareExpenses(a: Expense, b: Expense): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  const ta = a.time ?? '', tb = b.time ?? '';
  if (ta !== tb) return ta < tb ? 1 : -1;
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  return a.id < b.id ? 1 : -1;
}

export async function expensesBetween(start: string, end: string): Promise<Expense[]> {
  const xs = await db.expenses.where('date').between(start, end, true, true).toArray();
  return xs.sort(compareExpenses);
}

export async function allExpenses(): Promise<Expense[]> {
  return (await db.expenses.toArray()).sort(compareExpenses);
}

export async function recentExpenses(limit = 200): Promise<Expense[]> {
  return (await db.expenses.orderBy('date').reverse().limit(limit).toArray()).sort(compareExpenses);
}
