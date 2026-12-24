import { expect, type Locator, type Page } from '@playwright/test';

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

/** Pick a BS date (month 1-12) from a date field's calendar. */
export async function pickDate(scope: Page | Locator, label: RegExp, year: number, month: number, day: number) {
  await scope.getByRole('button', { name: label }).click();
  const cal = scope.getByRole('dialog', { name: label });
  await cal.getByRole('combobox', { name: /year/i }).selectOption(String(year));
  await cal.getByRole('combobox', { name: /month/i }).selectOption(String(month - 1));
  const pad = (n: number) => String(n).padStart(2, '0');
  await cal.locator(`[data-day="${year}-${pad(month)}-${pad(day)}"]:not([data-outside]) button`).click();
  await expect(cal).toBeHidden();
}
