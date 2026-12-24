import { describe, expect, it } from 'vitest';
import { formatNPR, paisaToPlain, parseAmount, sumPaisa } from '../../src/lib/money/npr';

const ok = (s: string) => { const r = parseAmount(s); if (!r.ok) throw new Error(r.error); return r.paisa; };

describe('parseAmount', () => {
  it('converts exactly to paisa', () => {
    expect(ok('125.50')).toBe(12550);
    expect(ok('125.5')).toBe(12550);
    expect(ok('0.10')).toBe(10);
    expect(ok('.5')).toBe(50);
    expect(ok('100')).toBe(10000);
    expect(ok('100.')).toBe(10000);
    expect(ok(' 1,250 ')).toBe(125000);
    expect(ok('0.29')).toBe(29); // float would give 28.999...
  });
  it('rejects bad input', () => {
    for (const s of ['', ' ', '0', '0.00', '-5', 'abc', '1.234', '1e3', '1.2.3', 'Infinity', 'NaN', '.'])
      expect(parseAmount(s).ok, s).toBe(false);
  });
});

describe('formatting & sums', () => {
  it('lakh/crore grouping', () => {
    expect(formatNPR(125000)).toBe('Rs. 1,250.00');
    expect(formatNPR(12500000)).toBe('Rs. 1,25,000.00');
    expect(formatNPR(1234567890)).toBe('Rs. 1,23,45,678.90');
    expect(formatNPR(5)).toBe('Rs. 0.05');
  });
  it('plain numbers for CSV', () => {
    expect(paisaToPlain(12550)).toBe('125.50');
    expect(paisaToPlain(1234567890)).toBe('12345678.90');
  });
  it('0.10 + 0.20 is exactly 0.30', () => {
    expect(sumPaisa([{ amountPaisa: ok('0.10') }, { amountPaisa: ok('0.20') }])).toBe(30);
  });
  it('sums many records exactly', () => {
    const xs = Array.from({ length: 10000 }, () => ({ amountPaisa: 10 }));
    expect(paisaToPlain(sumPaisa(xs))).toBe('1000.00');
  });
});

it('reads Nepali digits', () => expect(parseAmount('१,२५०.५')).toEqual({ ok: true, paisa: 125050 }));
