import { expect, test } from '@playwright/test';

test('a channel opened from a watch page shows its header, and the Vídeos tab its videos', async ({
  page,
}) => {
  await page.goto('/watch?v=dQw4w9WgXcQ');
  await page.getByTestId('owner-name').click();
  await expect(page).toHaveURL(/\/channel\/UC/);
  await expect(page.getByTestId('channel-name')).toContainText('Rick Astley');
  await page.getByRole('tab', { name: 'Vídeos' }).click();
  await expect
    .poll(() => page.getByTestId('grid-video').count(), { timeout: 30_000 })
    .toBeGreaterThanOrEqual(10);
});

test('a handle URL opens the same channel', async ({ page }) => {
  await page.goto('/c/@NASA');
  await expect(page.getByTestId('channel-name')).toHaveText('NASA');
});
