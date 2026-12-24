import { expect, test } from '@playwright/test';
import { addExpense, nav } from './helpers';

test('works offline after first load: reload, navigate, add, edit, export', async ({ page, context }) => {
  await page.goto('/');
  // Wait for the service worker to install and control the page.
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  // Deep link reload offline (navigateFallback)
  await page.goto('/history');
  await expect(page.getByRole('heading', { name: 'History' })).toBeVisible();
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();

  // Client-side navigation offline
  await nav(page, 'Home');
  await addExpense(page, '42', 'Offline add');
  await nav(page, 'History');
  await page.getByRole('button', { name: /Offline add/ }).click();
  await page.getByRole('dialog', { name: 'Expense' }).getByRole('button', { name: 'Edit' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit expense' });
  await edit.getByLabel('Amount').fill('43');
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('dialog', { name: 'Expense' }).getByText('Rs. 43.00')).toBeVisible();
  await page.keyboard.press('Escape');

  await nav(page, 'Settings');
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON backup' }).click();
  await dl;

  await page.reload();
  await nav(page, 'Home');
  await expect(page.getByRole('button', { name: /Offline add/ })).toBeVisible();

  // Home-screen shortcut opens the form offline, once
  await page.goto('/?add');
  await expect(page.getByRole('dialog', { name: 'Add expense' })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Add expense' })).toBeHidden();
  await context.setOffline(false);
});
