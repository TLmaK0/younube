import { expect, test } from '@playwright/test';

// Whether a short PLAYS depends on YouTube's sign-in wall for this connection (#19); the player box
// must then name it. What never changes: the feed opens on a short and ArrowDown moves to the next.
test('the Shorts entry opens a short and ArrowDown moves to the next one', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Shorts' }).first().click();
  await expect(page).toHaveURL(/\/shorts\/[A-Za-z0-9_-]{11}$/, { timeout: 45_000 });
  const first = page.url();
  const box = page.locator('.short-video');
  await expect(box.locator('video').or(box.locator('[role=alert][data-reason=bot_check]'))).toBeVisible({
    timeout: 45_000,
  });
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => page.url()).not.toBe(first);
  await expect(page).toHaveURL(/\/shorts\/[A-Za-z0-9_-]{11}$/);
});

test('a short that plays advances its clock', async ({ page }) => {
  await page.goto('/shorts');
  await expect(page).toHaveURL(/\/shorts\/[A-Za-z0-9_-]{11}$/, { timeout: 45_000 });
  const alert = page.locator('.short-video [role=alert]');
  const video = page.locator('.short-video video');
  await expect(video.or(alert)).toBeVisible({ timeout: 45_000 });
  if (await alert.isVisible()) return expect(alert).toHaveAttribute('data-reason', 'bot_check');
  await video.evaluate((v: HTMLVideoElement) => ((v.muted = true), v.play()));
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 45_000 })
    .toBeGreaterThan(1);
});

test('a short that does not exist is skipped to the next one in the feed', async ({ page }) => {
  const dead = 'zzzzzzzzzz0';
  await page.goto(`/shorts/${dead}`);
  await expect(page).toHaveURL(/\/shorts\/[A-Za-z0-9_-]{11}$/);
  await expect.poll(() => page.url(), { timeout: 45_000 }).not.toContain(dead);
  await expect(page).toHaveURL(/\/shorts\/[A-Za-z0-9_-]{11}$/);
});
