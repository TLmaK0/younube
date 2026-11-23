import { expect, test } from '@playwright/test';
import { feedRick } from './support/playback';

// The feed's shorts are recorded behind YouTube's sign-in wall from this datacenter IP (#19), and
// which ones are walled changes with each recording; the shorts player is fed RICK's recorded
// streams, so what is under test is the feed and its player, which must PLAY. (The dead short of the
// last test keeps its own answer: `unavailable`, which is what makes the feed skip it.)

test('the Shorts entry opens a short and ArrowDown moves to the next one', async ({ page }) => {
  await feedRick(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'Shorts' }).first().click();
  await expect(page).toHaveURL(/\/shorts\/[A-Za-z0-9_-]{11}$/, { timeout: 45_000 });
  const first = page.url();
  const box = page.locator('.short-video');
  await expect(box.locator('video')).toBeVisible({ timeout: 45_000 });
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => page.url()).not.toBe(first);
  await expect(page).toHaveURL(/\/shorts\/[A-Za-z0-9_-]{11}$/);
});

test('a short that plays advances its clock', async ({ page }) => {
  await feedRick(page);
  await page.goto('/shorts');
  await expect(page).toHaveURL(/\/shorts\/[A-Za-z0-9_-]{11}$/, { timeout: 45_000 });
  const video = page.locator('.short-video video');
  await expect(video).toBeVisible({ timeout: 45_000 });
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
