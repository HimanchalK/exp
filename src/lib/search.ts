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

/** Most used titles first, each as its latest expense. Expects `xs` newest first. */
export function suggestExpenses(xs: Expense[], typed: string, max = 5): Expense[] {
  const q = normalizeText(typed);
  const byTitle = new Map<string, { latest: Expense; n: number }>();
  for (const e of xs) {
    const k = normalizeText(e.title);
    const hit = byTitle.get(k);
    if (hit) hit.n++;
    else if (k !== q && k.includes(q)) byTitle.set(k, { latest: e, n: 1 });
  }
  return [...byTitle.values()].sort((a, b) => b.n - a.n).slice(0, max).map((x) => x.latest);
}
