import { expect, test } from '@playwright/test';
import { addExpense, nav, pickDate } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-29T07:30:00Z')); // 13:15 in Kathmandu
  await page.goto('/');
});

test('home shows BS and AD dates and empty state', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mangsir 13, 2083');
  await expect(page.getByText('November 29, 2026')).toBeVisible();
  await expect(page.getByText('Nothing recorded today')).toBeVisible();
  await expect(page.getByText('Nov 17 – Dec 15, 2026')).toBeVisible();
});

test('add, totals, persist after reload', async ({ page }) => {
  await addExpense(page, '125.50', 'Lunch', 'Offline');
  await addExpense(page, '0.10', 'चिया', 'Online');
  await addExpense(page, '0.20', 'Bus', 'Online');
  await expect(page.getByTestId('today-total')).toHaveText('Rs. 125.80');
  await expect(page.getByTestId('today-online')).toHaveText('Rs. 0.30');
  await expect(page.getByTestId('today-offline')).toHaveText('Rs. 125.50');
  await expect(page.getByText('3 expenses')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('today-total')).toHaveText('Rs. 125.80');
  await expect(page.getByTestId('month-total')).toHaveText('Rs. 125.80');
});

test('validation errors are shown next to fields', async ({ page }) => {
  await page.getByRole('button', { name: 'Add expense' }).first().click();
  const d = page.getByRole('dialog', { name: 'Add expense' });
  await d.getByLabel('Amount').fill('1.234');
  await d.getByRole('button', { name: 'Save expense' }).click();
  await expect(d.getByText('Use at most 2 decimal places.')).toBeVisible();
  await expect(d.getByText('Enter a title.')).toBeVisible();
  await expect(d.getByLabel('Amount')).toBeFocused();
});

test('Nepali date picker shows the AD date; past dates allowed', async ({ page }) => {
  await page.getByRole('button', { name: 'Add expense' }).first().click();
  const d = page.getByRole('dialog', { name: 'Add expense' });
  await expect(d.getByText('Mangsir 13, 2083')).toBeVisible();
  await pickDate(d, /^Date/, 2083, 1, 1);
  await expect(d).toBeVisible();
  await expect(d.getByText('Baishakh 1, 2083')).toBeVisible();
  await expect(d.getByText('April 14, 2026')).toBeVisible();
  expect(await d.getByText('Baishakh 1, 2083').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true); // not cut off
  await d.getByLabel('Amount').fill('50');
  await d.getByLabel('Title').fill('New year sweets');
  await d.getByRole('button', { name: 'Save expense' }).click();
  await expect(d).toBeHidden();
  await expect(page.getByText('Nothing recorded today')).toBeVisible(); // not today
  await nav(page, 'History');
  await expect(page.getByText('Baishakh 1, 2083')).toBeVisible();
});

test('view, edit, delete with confirmation', async ({ page }) => {
  await addExpense(page, '200', 'Taxi');
  await page.getByRole('button', { name: /Taxi/ }).click();
  const view = page.getByRole('dialog', { name: 'Expense' });
  await expect(view.getByText('Rs. 200.00')).toBeVisible();
  await expect(view.getByText('Mangsir 13, 2083')).toBeVisible();
  await view.getByRole('button', { name: 'Edit' }).click();
  const edit = page.getByRole('dialog', { name: 'Edit expense' });
  await expect(edit.getByLabel('Amount')).toHaveValue('200.00');
  await edit.getByLabel('Amount').fill('250');
  await edit.getByLabel('Title').fill('Taxi home');
  await edit.getByRole('button', { name: 'Clear time' }).click();
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(view.getByText('Rs. 250.00')).toBeVisible();
  await expect(view.getByText('Not set')).toBeVisible();
  await view.getByRole('button', { name: 'Delete' }).click();
  const del = page.getByRole('dialog', { name: 'Delete expense?' });
  await expect(del.getByText('“Taxi home”')).toBeVisible();
  await del.getByRole('button', { name: 'Cancel' }).click();
  await view.getByRole('button', { name: 'Delete' }).click();
  await del.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Nothing recorded today')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Nothing recorded today')).toBeVisible();
});

test('history search (Devanagari, case) and filters', async ({ page }) => {
  await addExpense(page, '10', 'Momo खाना', 'Offline');
  await addExpense(page, '20', 'Bus fare', 'Online');
  await nav(page, 'History');
  await expect(page).toHaveURL(/\/history$/);
  const search = page.getByRole('searchbox', { name: 'Search by title' });
  await search.fill('  MOMO ');
  await expect(page.getByRole('button', { name: /Momo/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Bus fare/ })).toBeHidden();
  await search.fill('खाना');
  await expect(page.getByRole('button', { name: /Momo/ })).toBeVisible();
  await search.fill('zzz');
  await expect(page.getByText('No matching expenses')).toBeVisible();
  await search.fill('');
  await page.getByRole('button', { name: /Filters/ }).click();
  await page.getByRole('radiogroup', { name: 'Payment method filter' }).getByRole('radio', { name: 'Online' }).click();
  await expect(page.getByRole('button', { name: /Momo/ })).toBeHidden();
  await pickDate(page, /^To\b/, 2083, 8, 13);
  await pickDate(page, /^From/, 2083, 8, 14);
  await expect(page.getByText('End date can’t be before start date.')).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.getByRole('button', { name: /Momo/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Bus fare/ })).toBeVisible();
});

test('payment label never reused for connectivity', async ({ page, context }) => {
  await context.setOffline(true);
  await page.evaluate(() => dispatchEvent(new Event('offline')));
  await expect(page.getByRole('status').filter({ hasText: 'No connection' })).toBeVisible();
  await context.setOffline(false);
});

test('suggestions repeat an expense, but never replace a typed amount', async ({ page }) => {
  await addExpense(page, '30', 'Chiya', 'Online');
  await addExpense(page, '250', 'Lunch', 'Offline');
  await page.getByRole('button', { name: 'Add expense' }).first().click();
  const d = page.getByRole('dialog', { name: 'Add expense' });
  await d.getByRole('button', { name: /^Chiya/ }).click();
  await expect(d.getByLabel('Amount')).toHaveValue('30.00');
  await expect(d.getByRole('radio', { name: /^Online/ })).toBeChecked();
  // Changing your mind replaces the suggested amount
  await d.getByLabel('Title').fill('');
  await d.getByRole('button', { name: /^Lunch/ }).click();
  await expect(d.getByLabel('Amount')).toHaveValue('250.00');
  await d.getByLabel('Amount').fill('45');
  await d.getByLabel('Title').fill('chi');
  await d.getByRole('button', { name: /^Chiya/ }).click();
  await expect(d.getByLabel('Amount')).toHaveValue('45');
  await d.getByRole('button', { name: 'Save expense' }).click();
  await expect(page.getByTestId('today-total')).toHaveText('Rs. 325.00');
});

test('history totals each Nepali month', async ({ page }) => {
  await addExpense(page, '100', 'Now');
  await page.getByRole('button', { name: 'Add expense' }).first().click();
  const d = page.getByRole('dialog', { name: 'Add expense' });
  await d.getByLabel('Amount').fill('40');
  await d.getByLabel('Title').fill('Earlier');
  await pickDate(d, /^Date/, 2083, 7, 30); // last day of Kartik
  await d.getByRole('button', { name: 'Save expense' }).click();
  await nav(page, 'History');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Mangsir 2083', 'Kartik 2083']);
  await expect(page.getByTestId('history-month-total')).toHaveText(['Rs. 100.00', 'Rs. 40.00']);
  // The older month's patro starts closed; picking a day moves to that day
  const day = page.getByRole('button', { name: 'Kartik 30, 2083, Rs. 40.00' });
  await expect(day).toBeHidden();
  await page.getByRole('heading', { name: 'Kartik 2083' }).click();
  await day.click();
  await expect(page.locator('#day-2026-11-16')).toBeFocused();
});

test('each recent day flies a kite that tells its amount', async ({ page }) => {
  await expect(page.getByText('No kites this week')).toBeVisible();
  await addExpense(page, '120', 'Tea');
  const kite = page.getByRole('button', { name: 'Mangsir 13, 2083, Rs. 120.00' });
  await kite.click({ force: true }); // it never stops swaying
  await expect(page.getByText('Mangsir 13, 2083 · Rs. 120.00')).toBeVisible();
});

test('the hosting badge never covers the bottom bar', async ({ page }) => {
  await page.evaluate(() => {
    const f = Object.assign(document.createElement('iframe'), { id: 'nl-badge-frame' });
    f.style.cssText = 'position:fixed;bottom:0;right:0;width:194px;height:64px;border:0;z-index:2147483645';
    document.body.append(f);
  });
  const badgeTop = page.viewportSize()!.height - 64 + 12; // the frame has 12px of empty space above the badge
  const add = (await page.getByRole('button', { name: 'Add expense' }).last().boundingBox())!;
  expect(add.y + add.height).toBeLessThanOrEqual(badgeTop);
});
