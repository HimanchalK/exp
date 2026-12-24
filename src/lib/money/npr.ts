/** Money is always integer paisa (1 NPR = 100 paisa). Convert only at boundaries. */

export const MAX_PAISA = 100_000_000_00; // Rs. 10,00,00,000.00 — sanity cap

const AMOUNT_RE = /^(\d*)(?:\.(\d*))?$/;

export type AmountResult = { ok: true; paisa: number } | { ok: false; error: string };

/** Parse user text like "125.5" or "१२५.५" into paisa (12550) without floating point. */
export function parseAmount(text: string): AmountResult {
  const s = text.trim().replace(/,/g, '').replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)));
  if (!s) return { ok: false, error: 'Enter an amount.' };
  const m = AMOUNT_RE.exec(s);
  if (!m || (!m[1] && !m[2])) return { ok: false, error: 'Enter a valid number.' };
  const frac = m[2] ?? '';
  if (frac.length > 2) return { ok: false, error: 'Use at most 2 decimal places.' };
  const paisa = Number(m[1] || '0') * 100 + Number(frac.padEnd(2, '0'));
  if (!Number.isSafeInteger(paisa) || paisa > MAX_PAISA) return { ok: false, error: 'Amount is too large.' };
  if (paisa <= 0) return { ok: false, error: 'Amount must be greater than zero.' };
  return { ok: true, paisa };
}

const grouping = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** 12500000 -> "Rs. 1,25,000.00" (lakh/crore grouping). */
export function formatNPR(paisa: number): string {
  const sign = paisa < 0 ? '-' : '';
  const abs = Math.abs(paisa);
  return `${sign}Rs. ${grouping.format(Math.floor(abs / 100))}.${String(abs % 100).padStart(2, '0')}`;
}

/** 12550 -> "125.50" (plain number for CSV / form inputs). */
export function paisaToPlain(paisa: number): string {
  const sign = paisa < 0 ? '-' : '';
  const abs = Math.abs(paisa);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export const sumPaisa = (xs: { amountPaisa: number }[]) => xs.reduce((s, x) => s + x.amountPaisa, 0);
