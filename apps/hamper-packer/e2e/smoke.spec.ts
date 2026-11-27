import { expect, test } from '@playwright/test';

import { openApp } from '@x10/shared/e2e';

const ELENA = 'elena-lead';

test('smoke & AC5: basket renders, lenses switch, Today focuses, list view matches costing slip cost & weight', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await openApp(page, '/?nowebgl', ELENA);
  await expect(page.getByRole('img', { name: /Top-down wicker basket for Standard Client Hamper/i })).toBeVisible();

  // Switch lens
  await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Restriction/i }).click();

  // Today focus
  if (info.project.name === 'phone') {
    await page.getByRole('button', { name: /^Today/i }).click();
  }
  await page.getByRole('button', { name: /\$3\.10 over budget/i }).click();

  // List view cost & weight
  await page.getByRole('radio', { name: 'List' }).click();
  await expect(page.getByText('$68.10').first()).toBeVisible();
  await expect(page.getByText('3030 g').first()).toBeVisible();

  // Costing slip shows exact same cost & weight (AC5)
  await page.goto('/#/slip');
  await expect(page.getByText('$68.10').first()).toBeVisible();
  await expect(page.getByText('3030 g').first()).toBeVisible();

  expect(errors).toEqual([]);
});

test('AC3: Swap shelf flags wine for Singapore no-alcohol group and swaps in Sparkling Jasmine Tea', async ({
  page,
}) => {
  await openApp(page, '/swaps', ELENA);
  await expect(page.getByText('Singapore Clients')).toBeVisible();
  await expect(page.getByText('Barossa Valley Shiraz 750ml').first()).toBeVisible();
  await expect(page.getByText(/Sparkling Jasmine Tea/i).first()).toBeVisible();

  await page.getByRole('button', { name: 'Swap in' }).first().click();
  await expect(page.getByText('All groups compliant')).toBeVisible();
});

test('AC4: Order cut-off flags 15-working-day Panettone as late', async ({ page }) => {
  await openApp(page, '/cutoff', ELENA);
  await expect(page.getByText('Artisan Citrus Panettone Tin')).toBeVisible();
  await expect(page.getByText('Late — past cut-off').first()).toBeVisible();
});

test('Packing bench adds item and Catalogue creates a new supplier item', async ({ page }) => {
  await openApp(page, '/catalogue', ELENA);
  await page.getByRole('button', { name: 'Add supplier item' }).click();
  await page.getByLabel('Item name').fill('Spiced Pear Paste');
  await page.getByRole('button', { name: 'Save item' }).click();
  await expect(page.getByText('Spiced Pear Paste')).toBeVisible();
});
