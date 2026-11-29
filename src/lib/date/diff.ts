import { parseISO } from './nepali-date';

/** Whole days from a to b (both YYYY-MM-DD). */
export function daysBetween(a: string, b: string): number {
  const x = parseISO(a), y = parseISO(b);
  if (!x || !y) return NaN;
  return Math.round((Date.UTC(y.y, y.m - 1, y.d) - Date.UTC(x.y, x.m - 1, x.d)) / 86_400_000);
}
