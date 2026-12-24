import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { addExpense, nav } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-29T07:30:00Z'));
  await page.goto('/');
});

test('JSON backup, then merge and replace restore', async ({ page }) => {
  await addExpense(page, '125.50', 'Lunch');
  await addExpense(page, '30', '=HYPERLINK("x")', 'Online');
  await nav(page, 'Settings');
  await expect(page.getByTestId('last-backup')).toHaveText('Never');

  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON backup' }).click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe('exp-backup-2026-11-29.json');
  const path = await file.path();
  const json = JSON.parse(await readFile(path, 'utf8'));
  expect(json).toMatchObject({ app: 'Exp', backupVersion: 1 });
  expect(json.expenses).toHaveLength(2);
  expect(json.expenses.map((e: { amountPaisa: number }) => e.amountPaisa).sort()).toEqual([12550, 3000]);
  await expect(page.getByTestId('last-backup')).toHaveText('Mangsir 13, 2083 · November 29, 2026');

  // Merge the same file: all duplicates
  await page.locator('#restore-file').setInputFiles(path);
  await expect(page.getByTestId('restore-preview')).toContainText('2 valid expenses');
  await page.getByRole('button', { name: 'Merge', exact: true }).click();
  await expect(page.getByText('Imported 0 · 2 already here · 0 conflicts skipped')).toBeVisible();

  // Add a third, then Replace with the 2-item backup (safety backup downloads first)
  await addExpense(page, '99', 'Extra');
  await page.locator('#restore-file').setInputFiles(path);
  await page.getByRole('radio', { name: 'Replace' }).click();
  await expect(page.getByText('All 3 current expenses will be replaced by the 2 from this backup.')).toBeVisible();
  const safety = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Replace data' }).click();
  await safety;
  await expect(page.getByText('Restored 2 expenses')).toBeVisible();
  await nav(page, 'Home');
  await expect(page.getByText('2 expenses', { exact: true })).toBeVisible();
});

test('invalid backup is rejected without changes', async ({ page }) => {
  await addExpense(page, '10', 'Keep me');
  await nav(page, 'Settings');
  await page.locator('#restore-file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"nope":true}') });
  await expect(page.getByText('This is not an Exp backup file.')).toBeVisible();
  await nav(page, 'Home');
  await expect(page.getByText('1 expense', { exact: true })).toBeVisible();
});

test('CSV export with BOM, escaping and formula neutralization', async ({ page }) => {
  await addExpense(page, '1250', 'Rent, "flat"');
  await addExpense(page, '5', '=1+1', 'Online');
  await nav(page, 'Settings');
  await expect(page.getByTestId('csv-count')).toHaveText('2 expenses will be exported.');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV' }).click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe('exp-expenses-2026-11-17-to-2026-11-29.csv');
  const text = await readFile(await file.path(), 'utf8');
  expect(text.charCodeAt(0)).toBe(0xfeff);
  expect(text).toContain('"Rent, ""flat"""');
  expect(text).toContain(",'=1+1,5.00,Online,");
  expect(text).toContain('1250.00');
  await page.getByLabel(/^From/).fill('2026-11-30');
  await page.getByLabel(/^To\b/).fill('2026-12-01');
  await expect(page.getByTestId('csv-count')).toHaveText('No expenses match this range.');
  await expect(page.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
});
