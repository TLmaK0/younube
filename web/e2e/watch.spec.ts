import { expect, test } from '@playwright/test';

test('the watch page shows title, owner, expandable description, comments and related videos', async ({
  page,
}) => {
  await page.goto('/watch?v=dQw4w9WgXcQ');
  await expect(page.getByTestId('watch-title')).toContainText('Never Gonna Give You Up');
  await expect(page.getByTestId('owner-name')).toContainText('Rick Astley');
  const description = page.getByTestId('description');
  const collapsed = await description.boundingBox();
  await description.click();
  await expect
    .poll(async () => (await description.boundingBox())?.height)
    .toBeGreaterThan(collapsed?.height ?? 0);
  await page.mouse.wheel(0, 1500);
  await expect.poll(() => page.getByTestId('comment').count(), { timeout: 30_000 }).toBeGreaterThanOrEqual(5);
  await expect.poll(() => page.getByTestId('related').count()).toBeGreaterThanOrEqual(5);
});

test('clicking a related video navigates to it', async ({ page }) => {
  await page.goto('/watch?v=dQw4w9WgXcQ');
  const first = page.getByTestId('related').first();
  await expect(first).toBeVisible({ timeout: 30_000 });
  const href = await first.getAttribute('href');
  await first.click();
  await expect(page).toHaveURL(new RegExp(`${href?.replace('?', '\\?')}$`));
  await expect(page.getByTestId('watch-title')).not.toContainText('Never Gonna Give You Up');
});
