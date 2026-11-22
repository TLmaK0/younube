import { expect, test } from '@playwright/test';

test('the app loads with its own name', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Clearplay');
});
