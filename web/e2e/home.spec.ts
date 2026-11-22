import { expect, test } from '@playwright/test';

test('home shows a grid of real videos and a chip changes it', async ({ page }) => {
  await page.goto('/');
  const cards = page.getByTestId('grid-video');
  await expect.poll(() => cards.count(), { timeout: 45_000 }).toBeGreaterThanOrEqual(12);
  const before = await cards.first().getAttribute('href');
  await page.getByRole('tab', { name: 'Videojuegos' }).click();
  await expect(page).toHaveURL(/chip=gaming/);
  await expect.poll(() => cards.first().getAttribute('href'), { timeout: 45_000 }).not.toBe(before);
  await expect.poll(() => cards.count()).toBeGreaterThanOrEqual(12);
});
