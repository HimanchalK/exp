import { BS_MONTHS, convertADToBS, convertBSToAD, getDaysInBSMonth, type BSDate } from '../../nepali/nepali-date';

/**
 * Date helpers. All calendar dates are plain `YYYY-MM-DD` strings (AD).
 * Never parse them with `new Date("YYYY-MM-DD")` (that is UTC and shifts days).
 */

export const TZ = 'Asia/Kathmandu';

const AD_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

/** First and last day of the table in src/nepali/nepali-date-data.ts: BS 1975 to 2100. */
export const MIN_AD = '1918-04-13';
export const MAX_AD = '2044-04-12';

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseISO(iso: string): { y: number; m: number; d: number } | null {
  const match = ISO_RE.exec(iso);
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const t = new Date(Date.UTC(y, m - 1, d));
  // Round-trip: rejects 2026-02-30 instead of rolling over.
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  return { y, m, d };
}

export const isValidISODate = (iso: string) => parseISO(iso) !== null;

const pad = (n: number) => String(n).padStart(2, '0');
const toISO = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

export function addDays(iso: string, days: number): string {
  const p = parseISO(iso);
  if (!p) throw new Error('Invalid date');
  const t = new Date(Date.UTC(p.y, p.m - 1, p.d + days));
  return toISO(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

/** 0 = Sunday. */
export function weekday(iso: string): number {
  const p = parseISO(iso);
  if (!p) throw new Error('Invalid date');
  return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
}

const partsFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

function kathmanduParts(now: Date) {
  const o: Record<string, string> = {};
  for (const p of partsFmt.formatToParts(now)) o[p.type] = p.value;
  return o;
}

/** Today's date in Asia/Kathmandu as YYYY-MM-DD. */
export function todayISO(now = new Date()): string {
  const o = kathmanduParts(now);
  return `${o.year}-${o.month}-${o.day}`;
}

/** Current time in Asia/Kathmandu as HH:mm. */
export function nowTime(now = new Date()): string {
  const o = kathmanduParts(now);
  return `${o.hour}:${o.minute}`;
}

/** Milliseconds until the next midnight in Asia/Kathmandu. */
export function msUntilMidnight(now = new Date()): number {
  const o = kathmanduParts(now);
  const elapsed = (Number(o.hour) * 3600 + Number(o.minute) * 60 + Number(o.second)) * 1000 + now.getMilliseconds();
  return 86_400_000 - elapsed;
}

/** Kathmandu-local ISO timestamp with offset, e.g. 2026-11-29T13:15:00.000+05:45. */
export function nowTimestamp(now = new Date()): string {
  const o = kathmanduParts(now);
  const ms = String(now.getMilliseconds()).padStart(3, '0');
  return `${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}:${o.second}.${ms}+05:45`;
}

/** `YYYY-MM-DD` -> a Date whose local fields are that day (noon, so DST can't shift it). */
export function toDate(iso: string): Date | undefined {
  const p = parseISO(iso);
  return p ? new Date(p.y, p.m - 1, p.d, 12) : undefined;
}

/** Local calendar day of a Date -> `YYYY-MM-DD`. */
export const fromDate = (d: Date) => toISO(d.getFullYear(), d.getMonth() + 1, d.getDate());

/** AD -> BS. Returns null if invalid or outside the supported range. */
export function toBS(iso: string): BSDate | null {
  const d = toDate(iso);
  return d ? convertADToBS(d) : null;
}

export function formatBS(iso: string): string | null {
  const bs = toBS(iso);
  return bs ? `${BS_MONTHS.en[bs.month]} ${bs.day}, ${bs.year}` : null;
}

export function formatAD(iso: string): string {
  const p = parseISO(iso);
  return p ? `${AD_MONTHS[p.m - 1]} ${p.d}, ${p.y}` : iso;
}

export function formatADShort(iso: string, withYear = false): string {
  const p = parseISO(iso);
  if (!p) return iso;
  const s = `${AD_MONTHS[p.m - 1].slice(0, 3)} ${p.d}`;
  return withYear ? `${s}, ${p.y}` : s;
}

/** The BS month containing `iso`, with its inclusive AD range. */
export function bsMonthRange(iso: string): { label: string; start: string; end: string } | null {
  const bs = toBS(iso);
  if (!bs) return null;
  const start = fromDate(convertBSToAD({ ...bs, day: 1 })!);
  const end = addDays(start, getDaysInBSMonth(bs.year, bs.month)! - 1);
  return { label: `${BS_MONTHS.en[bs.month]} ${bs.year}`, start, end };
}

/** "Nov 17 – Dec 15, 2026" */
export function formatADRange(start: string, end: string): string {
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return `${formatADShort(start, !sameYear)} – ${formatADShort(end, true)}`;
}

/** "1:15 PM" from "13:15" */
export function formatTime(t?: string): string {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
