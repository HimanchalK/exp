import { describe, expect, it } from 'vitest';
import { fromDate, toDate, weekday } from '../../src/lib/date/nepali-date';
import {
  addDays, bsMonthRange, formatAD, formatADRange, formatBS, formatTime, isValidISODate,
  msUntilMidnight, nowTime, nowTimestamp, toBS, todayISO,
} from '../../src/lib/date/nepali-date';

// Anchors from published calendars / news reports.
const ANCHORS: [string, string][] = [
  ['2024-04-13', 'Baishakh 1, 2081'],
  ['2025-04-14', 'Baishakh 1, 2082'],
  ['2026-04-14', 'Baishakh 1, 2083'],
  ['2026-11-17', 'Mangsir 1, 2083'],
  ['2026-11-29', 'Mangsir 13, 2083'],
  ['2026-12-16', 'Poush 1, 2083'],
  ['2027-04-14', 'Baishakh 1, 2084'],
];

describe('AD -> BS', () => {
  it.each(ANCHORS)('%s is %s', (ad, bs) => expect(formatBS(ad)).toBe(bs));

  it('month and year boundaries', () => {
    expect(formatBS('2026-11-16')).toBe('Kartik 30, 2083');
    expect(formatBS('2026-12-15')).toBe('Mangsir 29, 2083');
    expect(formatBS('2026-04-13')).toMatch(/^Chaitra \d+, 2082$/);
    expect(formatBS('2027-04-13')).toMatch(/^Chaitra \d+, 2083$/);
  });

  it('out of range returns null, not a wrong date', () => {
    expect(toBS('1918-04-12')).toBeNull();
    expect(toBS('2044-04-13')).toBeNull();
    expect(formatBS('1918-04-13')).toBe('Baishakh 1, 1975');
    expect(formatBS('2044-04-12')).toBe('Chaitra 30, 2100');
  });

  it('month range reaches the last supported month', () => {
    expect(bsMonthRange('2044-04-12')).toMatchObject({ label: 'Chaitra 2100', end: '2044-04-12' });
  });
  it('Date round-trip keeps the day', () => expect(fromDate(toDate('2026-11-29')!)).toBe('2026-11-29'));
});

describe('BS month range', () => {
  it('Mangsir 2083 is Nov 17 – Dec 15, 2026', () => {
    const r = bsMonthRange('2026-11-29')!;
    expect(r).toEqual({ label: 'Mangsir 2083', start: '2026-11-17', end: '2026-12-15' });
    expect(formatADRange(r.start, r.end)).toBe('Nov 17 – Dec 15, 2026');
  });
  it('first and last day of a month map to the same month', () => {
    expect(bsMonthRange('2026-11-17')!.label).toBe('Mangsir 2083');
    expect(bsMonthRange('2026-12-15')!.label).toBe('Mangsir 2083');
    expect(bsMonthRange('2026-12-16')!.label).toBe('Poush 2083');
  });
  it('Chaitra rolls over to next BS year', () => {
    const r = bsMonthRange('2027-04-13')!;
    expect(r.label).toBe('Chaitra 2083');
    expect(r.end).toBe('2027-04-13');
  });
  it('range across AD years shows both years', () => {
    expect(formatADRange('2026-12-16', '2027-01-14')).toBe('Dec 16, 2026 – Jan 14, 2027');
  });
});

describe('date-only validation', () => {
  it('rejects impossible dates by round-trip', () => {
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(isValidISODate('2026-13-01')).toBe(false);
    expect(isValidISODate('2026-2-3')).toBe(false);
    expect(isValidISODate('2028-02-29')).toBe(true);
    expect(isValidISODate('2026-02-29')).toBe(false);
  });
  it('addDays crosses months/years without timezone drift', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('formats AD without parsing as UTC', () => {
    expect(formatAD('2026-11-29')).toBe('November 29, 2026');
    expect(formatAD('2026-01-01')).toBe('January 1, 2026');
  });
});

describe('Asia/Kathmandu today', () => {
  it('rolls over at Kathmandu midnight (UTC+5:45)', () => {
    expect(todayISO(new Date('2026-11-29T18:14:59Z'))).toBe('2026-11-29');
    expect(todayISO(new Date('2026-11-29T18:15:00Z'))).toBe('2026-11-30');
    expect(nowTime(new Date('2026-11-29T18:15:00Z'))).toBe('00:00');
  });
  it('ms until midnight', () => {
    expect(msUntilMidnight(new Date('2026-11-29T18:14:00Z'))).toBe(60_000);
    expect(msUntilMidnight(new Date('2026-11-29T18:15:00Z'))).toBe(86_400_000);
  });
  it('timestamp carries +05:45 offset', () => {
    expect(nowTimestamp(new Date('2026-11-29T07:30:00.123Z'))).toBe('2026-11-29T13:15:00.123+05:45');
  });
  it('formats time', () => {
    expect(formatTime('00:05')).toBe('12:05 AM');
    expect(formatTime('13:15')).toBe('1:15 PM');
    expect(formatTime(undefined)).toBe('');
  });
});

it('weekday starts at Sunday', () => {
  expect(weekday('2026-11-29')).toBe(0);
  expect(weekday('2026-11-17')).toBe(2);
});
