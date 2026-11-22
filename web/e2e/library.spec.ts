import { expect, test } from '@playwright/test';

test('subscribing from a watch page puts the channel in the guide and its videos in the subscriptions feed', async ({
  page,
}) => {
  await page.goto('/watch?v=dQw4w9WgXcQ');
  const subscribe = page.getByTestId('subscribe');
  await expect(subscribe).toHaveText('Suscribirse', { timeout: 30_000 });
  await subscribe.click();
  await expect(subscribe).toHaveText('Suscrito');
  await page.goto('/');
  await expect(page.getByTestId('guide-subscriptions')).toContainText('Rick Astley');
  await page.goto('/feed/subscriptions');
  await expect
    .poll(() => page.getByTestId('grid-video').count(), { timeout: 45_000 })
    .toBeGreaterThanOrEqual(5);
  await page.goto('/feed/channels');
  await page.getByTestId('subscribe').first().click();
  await expect(page.getByTestId('subscribe')).toHaveCount(0);
});

test('a watched video lands in history, and history can be cleared', async ({ page }) => {
  await page.goto('/watch?v=dQw4w9WgXcQ');
  await expect(page.getByTestId('watch-title')).toBeVisible({ timeout: 30_000 });
  await page.goto('/feed/history');
  // other specs share this server and watch videos too, so the video is looked for, not assumed first
  await expect(
    page.getByTestId('result-video').filter({ hasText: 'Never Gonna Give You Up' }),
  ).not.toHaveCount(0);
  await page.getByTestId('clear-history').click();
  await expect(page.getByTestId('result-video')).toHaveCount(0);
});

test('watch later and likes keep the video in their lists', async ({ page }) => {
  await page.goto('/watch?v=dQw4w9WgXcQ');
  await page.getByTestId('like').click({ timeout: 30_000 });
  await page.getByTestId('save').click();
  await page.getByTestId('save-menu').getByText('Ver más tarde').click();
  await page.goto('/playlist?list=WL');
  await expect(page.getByTestId('result-video')).toHaveCount(1);
  await page.goto('/playlist?list=LL');
  await expect(page.getByTestId('result-video')).toHaveCount(1);
});

test('a failed library write is shown with its reason', async ({ page }) => {
  await page.route('**/api/subscriptions', (route) => route.fulfill({ status: 500, body: '{}' }));
  await page.goto('/watch?v=dQw4w9WgXcQ');
  await page.getByTestId('subscribe').click({ timeout: 30_000 });
  await expect(page.getByRole('alert')).toHaveAttribute('data-reason', 'write');
});
