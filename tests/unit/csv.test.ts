import { describe, expect, it } from 'vitest';
import { buildCSV, csvFilename } from '../../src/lib/export/csv';
import type { Expense } from '../../src/lib/types';

const e = (title: string, extra: Partial<Expense> = {}): Expense => ({
  id: 'x', title, amountPaisa: 12550, paymentMethod: 'offline', date: '2026-11-29', time: '13:15',
  createdAt: '2026-11-29T13:15:00.000+05:45', updatedAt: '2026-11-29T13:15:00.000+05:45', ...extra,
});

describe('CSV', () => {
  it('has BOM, header, numeric amount, both dates, no id', () => {
    const csv = buildCSV([e('Lunch')]);
    expect(csv.startsWith('﻿')).toBe(true);
    const lines = csv.slice(1).trim().split('\r\n');
    expect(lines[0]).toBe('Date (AD),Date (BS),Title,Amount,Payment Method,Time');
    expect(lines[1]).toBe('2026-11-29,"Mangsir 13, 2083",Lunch,125.50,Offline,13:15');
    expect(csv).not.toContain(',x,');
  });
  it('escapes commas, quotes, newlines', () => {
    const csv = buildCSV([e('a, "b"\nc')]);
    expect(csv).toContain('"a, ""b""\nc"');
  });
  it('neutralizes formula prefixes', () => {
    for (const t of ['=SUM(A1)', '+1', '-1', '@x', '\tx', '\rx']) {
      const csv = buildCSV([e(t)]);
      expect(csv).toContain(`'${t.slice(0, 1)}`);
    }
  });
  it('keeps Devanagari and empty time', () => {
    const csv = buildCSV([e('खाना', { time: undefined, paymentMethod: 'online', amountPaisa: 100000000 })]);
    expect(csv).toContain('खाना,1000000.00,Online,\r\n');
  });
  it('filename', () => expect(csvFilename('2026-11-01', '2026-11-29')).toBe('exp-expenses-2026-11-01-to-2026-11-29.csv'));
});
