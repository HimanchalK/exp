import { expect, it } from 'vitest';
import { buildRidge } from '../../src/lib/ridge';

const month = (days: Record<number, number>) => Array.from({ length: 30 }, (_, i) => days[i] ?? 0);

it('the costliest day is the highest peak, and everything stays in the box', () => {
  const { heights } = buildRidge(month({ 3: 500, 12: 1_800_000, 13: 900_000, 28: 4000 }));
  expect(heights).toHaveLength(61);
  expect(heights.indexOf(Math.max(...heights))).toBe(12 * 2 + 1);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...heights)).toBeLessThanOrEqual(100);
});
it('an empty month is low hills, with valid paths', () => {
  const r = buildRidge(month({}));
  expect(Math.max(...r.heights)).toBeLessThan(15);
  expect(r.rock).not.toMatch(/NaN|Infinity/);
});
