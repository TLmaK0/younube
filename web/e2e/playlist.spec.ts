import { expect, test } from '@playwright/test';

test('a YouTube playlist lists its videos and Play all opens the watch page with the queue', async ({
  page,
}) => {
  await page.goto('/playlist?list=PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI');
  await expect(page.getByTestId('playlist-title')).not.toBeEmpty({ timeout: 30_000 });
  await expect.poll(() => page.getByTestId('result-video').count()).toBeGreaterThanOrEqual(5);
  await page.getByTestId('play-all').click();
  await expect(page).toHaveURL(/\/watch\?v=.+&list=PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI/);
  await expect(page.getByTestId('queue')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('queue').locator('li.current')).toHaveCount(1);
});

test('a playlist search result opens its playlist page', async ({ page }) => {
  await page.goto('/results?search_query=lofi&type=playlist');
  await page.getByTestId('result-playlist').first().click({ timeout: 30_000 });
  await expect(page).toHaveURL(/\/playlist\?list=/);
  await expect(page.getByTestId('playlist-title')).not.toBeEmpty({ timeout: 30_000 });
});
