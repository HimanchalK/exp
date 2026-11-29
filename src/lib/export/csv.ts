import { formatBS } from '../date/nepali-date';
import { paisaToPlain } from '../money/npr';
import type { Expense } from '../types';

const HEADER = ['Date (AD)', 'Date (BS)', 'Title', 'Amount', 'Payment Method', 'Time'];

/** Neutralize spreadsheet formulas: =, +, -, @, tab, CR at the start. */
export function neutralize(s: string): string {
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

export function csvCell(s: string): string {
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** UTF-8 with BOM so Excel reads Devanagari correctly. Rows are expected sorted. */
export function buildCSV(expenses: Expense[]): string {
  const rows = expenses.map((e) => [
    e.date,
    formatBS(e.date) ?? '',
    neutralize(e.title),
    paisaToPlain(e.amountPaisa),
    e.paymentMethod === 'online' ? 'Online' : 'Offline',
    e.time ?? '',
  ]);
  return '﻿' + [HEADER, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export const csvFilename = (start: string, end: string) => `exp-expenses-${start}-to-${end}.csv`;
