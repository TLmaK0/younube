import { expect, test } from '@playwright/test';

test('typing shows suggestions, picking one lists real results, scrolling loads more', async ({ page }) => {
  await page.goto('/');
  await page.getByPlaceholder('Buscar').fill('lofi');
  const suggestion = page.getByTestId('suggestions').getByRole('option').first();
  await expect(suggestion).toBeVisible();
  await suggestion.click();
  await expect(page).toHaveURL(/results\?search_query=lofi/);
  const videos = page.getByTestId('result-video');
  await expect.poll(() => videos.count()).toBeGreaterThanOrEqual(10);
  const before = await videos.count();
  await page.mouse.wheel(0, 20000);
  await expect.poll(() => videos.count(), { timeout: 30_000 }).toBeGreaterThan(before);
});

test('Filtros -> Tipo -> Canales lists channels', async ({ page }) => {
  await page.goto('/results?search_query=NASA');
  await page.getByRole('button', { name: 'Filtros de búsqueda' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Canales' }).click();
  // What we prove is the filter (only channel rows), not YouTube's ranking of NASA's channels.
  const channels = page.getByTestId('result-channel');
  await expect.poll(() => channels.count()).toBeGreaterThanOrEqual(3);
  await expect(page.getByTestId('result-video')).toHaveCount(0);
  const names = (await channels.locator('.row-title').allInnerTexts()).slice(0, 5);
  expect(names.some((n) => /nasa/i.test(n))).toBe(true);
});

test('a server failure renders its reason, not an empty page', async ({ page }) => {
  await page.route('**/api/search?**', (route) =>
    route.fulfill({ status: 502, body: '{"error":"upstream"}' }),
  );
  await page.goto('/results?search_query=anything');
  await expect(page.getByRole('alert')).toHaveAttribute('data-reason', 'upstream');
});
