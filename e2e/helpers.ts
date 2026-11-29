import { expect, type Page } from '@playwright/test';

export async function addExpense(page: Page, amount: string, title: string, method: 'Online' | 'Offline' = 'Offline') {
  await page.getByRole('button', { name: 'Add expense' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Add expense' });
  await expect(dialog.getByLabel('Amount')).toBeFocused();
  await dialog.getByLabel('Amount').fill(amount);
  await dialog.getByLabel('Title').fill(title);
  await dialog.getByRole('radio', { name: new RegExp(`^${method}`) }).click();
  await dialog.getByRole('button', { name: 'Save expense' }).click();
  await expect(dialog).toBeHidden();
}

export const nav = (page: Page, name: 'Home' | 'History' | 'Settings') =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click();
