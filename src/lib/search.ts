import type { Expense, PaymentMethod } from './types';

export const normalizeText = (s: string) => s.normalize('NFKC').toLocaleLowerCase().trim();

export interface Filters { q: string; start: string; end: string; method: 'all' | PaymentMethod }
export const EMPTY_FILTERS: Filters = { q: '', start: '', end: '', method: 'all' };

/** Expects `xs` already sorted. Date range is inclusive; empty bounds are open. */
export function applyFilters(xs: Expense[], f: Filters): Expense[] {
  const q = normalizeText(f.q);
  return xs.filter(
    (e) =>
      (!f.start || e.date >= f.start) &&
      (!f.end || e.date <= f.end) &&
      (f.method === 'all' || e.paymentMethod === f.method) &&
      (!q || normalizeText(e.title).includes(q)),
  );
}
