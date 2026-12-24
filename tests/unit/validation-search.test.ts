import { describe, expect, it } from 'vitest';
import { applyFilters, EMPTY_FILTERS, suggestExpenses } from '../../src/lib/search';
import type { Expense } from '../../src/lib/types';
import { validateExpenseInput } from '../../src/lib/validation/expense';

const base = { title: 'Lunch', amountPaisa: 100, paymentMethod: 'online' as const, date: '2026-11-29' };

describe('validateExpenseInput', () => {
  it('accepts valid', () => expect(validateExpenseInput(base)).toEqual({}));
  it('rejects bad fields', () => {
    expect(validateExpenseInput({ ...base, title: '   ' }).title).toBeTruthy();
    expect(validateExpenseInput({ ...base, amountPaisa: 0 }).amount).toBeTruthy();
    expect(validateExpenseInput({ ...base, amountPaisa: 1.5 }).amount).toBeTruthy();
    expect(validateExpenseInput({ ...base, paymentMethod: 'cash' as never }).paymentMethod).toBeTruthy();
    expect(validateExpenseInput({ ...base, date: '2026-02-30' }).date).toBeTruthy();
    expect(validateExpenseInput({ ...base, date: '2050-01-01' }).date).toBeTruthy();
    expect(validateExpenseInput({ ...base, time: '24:00' }).time).toBeTruthy();
  });
  it('allows Devanagari titles', () => expect(validateExpenseInput({ ...base, title: 'चिया' })).toEqual({}));
});

const mk = (id: string, title: string, date: string, paymentMethod: Expense['paymentMethod']): Expense =>
  ({ id, title, date, paymentMethod, amountPaisa: 100, createdAt: id, updatedAt: id });
const xs = [
  mk('1', 'Momo खाना', '2026-11-29', 'offline'),
  mk('2', 'Bus', '2026-11-20', 'online'),
  mk('3', 'Tea', '2026-11-01', 'offline'),
];

describe('applyFilters', () => {
  it('search is trimmed, case-insensitive, Devanagari-aware', () => {
    expect(applyFilters(xs, { ...EMPTY_FILTERS, q: '  MOMO ' }).map((x) => x.id)).toEqual(['1']);
    expect(applyFilters(xs, { ...EMPTY_FILTERS, q: 'खाना' }).map((x) => x.id)).toEqual(['1']);
    // Decomposed vs composed input still matches
    expect(applyFilters([mk('4', 'café', '2026-11-01', 'online')], { ...EMPTY_FILTERS, q: 'café' })).toHaveLength(1);
  });
  it('date range is inclusive', () => {
    expect(applyFilters(xs, { ...EMPTY_FILTERS, start: '2026-11-01', end: '2026-11-20' }).map((x) => x.id)).toEqual(['2', '3']);
  });
  it('payment filter', () => {
    expect(applyFilters(xs, { ...EMPTY_FILTERS, method: 'online' }).map((x) => x.id)).toEqual(['2']);
  });
  it('empty filters return everything', () => expect(applyFilters(xs, EMPTY_FILTERS)).toHaveLength(3));
});

describe('suggestExpenses', () => {
  const recent = [
    mk('9', 'Bus', '2026-11-29', 'online'),
    mk('8', 'chiya ', '2026-11-28', 'offline'),
    mk('7', 'Chiya', '2026-11-27', 'online'),
  ];
  const ids = (typed: string, max?: number) => suggestExpenses(recent, typed, max).map((x) => x.id);
  it('ranks by use, one per title, latest expense wins', () => expect(ids('')).toEqual(['8', '9']));
  it('narrows as you type and hides an exact match', () => {
    expect(ids('CHI')).toEqual(['8']);
    expect(ids('Chiya')).toEqual([]);
  });
  it('respects the limit', () => expect(ids('', 1)).toEqual(['8']));
});
