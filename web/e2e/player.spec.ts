import { expect, test } from '@playwright/test';

test('a real video plays through our proxy with every quality in the menu', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => {
    const host = new URL(r.url()).hostname;
    if (/googlevideo|doubleclick|googlesyndication|googleads/.test(host)) external.push(host);
  });
  await page.goto('/watch?v=dQw4w9WgXcQ');
  const video = page.locator('video');
  await expect(video).toBeVisible();
  await video.evaluate((v: HTMLVideoElement) => ((v.muted = true), v.play()));
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 45_000 })
    .toBeGreaterThan(2);
  await page.getByTestId('player').hover();
  await page.getByTestId('settings').click();
  await page.getByTestId('quality-entry').click();
  await expect.poll(() => page.getByTestId('quality-list').locator('li').count()).toBeGreaterThanOrEqual(4);
  expect(external).toEqual([]);
});

test('keyboard shortcuts drive the player', async ({ page }) => {
  await page.goto('/watch?v=dQw4w9WgXcQ');
  const video = page.locator('video');
  await video.evaluate((v: HTMLVideoElement) => ((v.muted = true), v.play()));
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 45_000 })
    .toBeGreaterThan(1);
  await page.keyboard.press('k');
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  const before = await video.evaluate((v: HTMLVideoElement) => v.currentTime);
  await page.keyboard.press('l');
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(before + 5);
});

test('an id YouTube does not know renders a reason, not a black box', async ({ page }) => {
  await page.goto('/watch?v=aaaaaaaaaaa');
  await expect(page.getByRole('alert')).toHaveAttribute('data-reason', 'unavailable', { timeout: 45_000 });
});

test("YouTube's sign-in wall is named inside the player box", async ({ page }) => {
  await page.route('**/api/streams/**', (route) =>
    route.fulfill({ status: 403, body: '{"error":"bot_check"}' }),
  );
  await page.goto('/watch?v=dQw4w9WgXcQ');
  await expect(page.locator('.player [role=alert]')).toHaveAttribute('data-reason', 'bot_check');
});
