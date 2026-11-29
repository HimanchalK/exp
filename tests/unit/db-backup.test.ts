import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/lib/db/database';
import { addExpense, allExpenses, deleteExpense, updateExpense } from '../../src/lib/db/expenses';
import { buildBackup, parseBackup, restoreMerge, restoreReplace } from '../../src/lib/export/backup';

beforeEach(async () => { await db.expenses.clear(); });

const input = { title: 'Lunch', amountPaisa: 25000, paymentMethod: 'offline' as const, date: '2026-11-29', time: '13:15' };

describe('expense CRUD', () => {
  it('add, update (clear time), delete', async () => {
    const e = await addExpense({ ...input, title: '  Lunch  ' });
    expect(e.title).toBe('Lunch');
    expect(Number.isInteger(e.amountPaisa)).toBe(true);
    const u = await updateExpense(e.id, { ...input, title: 'Dinner', time: undefined });
    expect(u.createdAt).toBe(e.createdAt);
    expect((await db.expenses.get(e.id))).not.toHaveProperty('time');
    await deleteExpense(e.id);
    expect(await db.expenses.count()).toBe(0);
  });
  it('rejects invalid input without writing', async () => {
    await expect(addExpense({ ...input, title: '' })).rejects.toThrow();
    await expect(addExpense({ ...input, date: '2026-02-30' })).rejects.toThrow();
    expect(await db.expenses.count()).toBe(0);
  });
  it('sorts newest first, untimed after timed, then createdAt', async () => {
    await db.expenses.bulkAdd([
      { id: 'a', title: 'a', amountPaisa: 1, paymentMethod: 'online', date: '2026-11-28', time: '23:00', createdAt: '1', updatedAt: '1' },
      { id: 'b', title: 'b', amountPaisa: 1, paymentMethod: 'online', date: '2026-11-29', createdAt: '2', updatedAt: '2' },
      { id: 'c', title: 'c', amountPaisa: 1, paymentMethod: 'online', date: '2026-11-29', time: '08:00', createdAt: '3', updatedAt: '3' },
      { id: 'd', title: 'd', amountPaisa: 1, paymentMethod: 'online', date: '2026-11-29', createdAt: '4', updatedAt: '4' },
    ]);
    expect((await allExpenses()).map((e) => e.id)).toEqual(['c', 'd', 'b', 'a']);
  });
});

describe('backup & restore', () => {
  it('round-trips through JSON', async () => {
    await addExpense(input);
    await addExpense({ ...input, title: 'चिया', time: undefined });
    const text = JSON.stringify(buildBackup(await allExpenses()));
    const r = parseBackup(text);
    if (!r.ok) throw new Error(r.error);
    expect(r.backup.valid).toHaveLength(2);
    expect(r.backup.invalid).toHaveLength(0);
  });

  it('rejects malformed / unsupported files', () => {
    expect(parseBackup('not json').ok).toBe(false);
    expect(parseBackup('[]').ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: 'Other', backupVersion: 1, expenses: [] })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: 'Exp', backupVersion: 99, expenses: [] })).ok).toBe(false);
  });

  it('flags invalid records and duplicate ids', () => {
    const good = { id: '1', ...input, createdAt: '2026-11-29T13:15:00.000+05:45', updatedAt: '2026-11-29T13:15:00.000+05:45' };
    const r = parseBackup(JSON.stringify({
      app: 'Exp', backupVersion: 1, expenses: [
        good, { ...good }, { ...good, id: '2', date: '2026-02-30' }, { ...good, id: '3', paymentMethod: 'card' },
        { ...good, id: '4', amountPaisa: 12.5 }, { ...good, id: '5', title: '<img src=x>' }, 'junk',
      ],
    }));
    if (!r.ok) throw new Error(r.error);
    expect(r.backup.valid.map((e) => e.id)).toEqual(['1', '5']);
    expect(r.backup.invalid.map((i) => i.index)).toEqual([1, 2, 3, 4, 6]);
  });

  it('replace is atomic: failure leaves data untouched', async () => {
    await addExpense(input);
    const before = await allExpenses();
    const bad = [{ ...before[0], id: 'n1' }, { ...before[0], id: 'n1' }]; // duplicate key -> bulkAdd throws
    await expect(restoreReplace(bad)).rejects.toThrow();
    expect(await allExpenses()).toEqual(before);
  });

  it('replace swaps everything', async () => {
    await addExpense(input);
    const incoming = [{ ...(await allExpenses())[0], id: 'new' }];
    await restoreReplace(incoming);
    expect((await allExpenses()).map((e) => e.id)).toEqual(['new']);
  });

  it('merge reports imported / duplicate / conflict and never overwrites', async () => {
    const existing = await addExpense(input);
    const report = await restoreMerge([existing, { ...existing, id: 'fresh' }]);
    expect(report).toEqual({ imported: 1, duplicates: 1, conflicts: 0 });
    const r2 = await restoreMerge([{ ...existing, title: 'Changed' }]);
    expect(r2).toEqual({ imported: 0, duplicates: 0, conflicts: 1 });
    expect((await db.expenses.get(existing.id))!.title).toBe('Lunch');
  });
});
