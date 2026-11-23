import { expect, test, type Page } from '@playwright/test';
import { feedRick } from './support/playback';
import { dpadTo, focusedId, typeOnScreen } from './tvDpad';

// Issue #25: the 10-foot interface, driven ONLY by the keyboard a TV remote turns into. Typing on
// the on-screen keyboard and starting a real stream take longer than the suite's default minute.
test.use({ viewport: { width: 1920, height: 1080 }, screenshot: 'only-on-failure' });
test.describe.configure({ timeout: 150_000 });

const focusedCard = (page: Page) => page.locator('[data-testid=tv-video]:focus');

// Which home or search video YouTube lets this IP play changes with each recording; the TV player is
// fed RICK's recorded streams, so what is under test (the D-pad, the player keys) always PLAYS.
test.beforeEach(({ page }) => feedRick(page));

// What the player ended in: playing, or the reason it names.
async function playbackOutcome(page: Page): Promise<string> {
  const alert = page.locator('.tv-watch [role=alert]');
  if (await alert.count()) return (await alert.getAttribute('data-reason')) ?? 'alert';
  const video = page.locator('video.tv-video');
  if (!(await video.count())) return 'waiting';
  return (await video.evaluate((v: HTMLVideoElement) => v.currentTime > 0)) ? 'plays' : 'waiting';
}

const currentTime = (page: Page) =>
  page.locator('video.tv-video').evaluate((v: HTMLVideoElement) => v.currentTime);

// The video plays; ArrowRight must jump 10 s ahead and ArrowDown must open the up-next row, which
// Back closes without leaving the player.
async function playAndSeek(page: Page): Promise<void> {
  await expect.poll(() => playbackOutcome(page), { timeout: 60_000 }).toBe('plays');
  const before = await currentTime(page);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => currentTime(page)).toBeGreaterThan(before + 8);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-testid=tv-upnext] [data-testid=tv-video]:focus')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('tv-upnext')).toHaveCount(0);
}

test('the D-pad opens a home video, which plays and seeks, and Back returns focus to its card', async ({
  page,
}) => {
  await page.goto('/tv');
  await expect(focusedCard(page)).toBeVisible({ timeout: 45_000 });
  const first = await focusedId(page);
  await page.keyboard.press('ArrowRight');
  const card = await focusedId(page);
  expect(card).toMatch(/^home-all:/);
  expect(card).not.toBe(first);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`/tv/watch?v=${card?.split(':')[1]}`);
  await playAndSeek(page);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/tv');
  await expect.poll(() => focusedId(page)).toBe(card);
});

test('a query typed on the on-screen keyboard opens a result that plays and seeks', async ({ page }) => {
  await page.goto('/tv');
  await expect(focusedCard(page)).toBeVisible({ timeout: 45_000 });
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('rail-home')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByTestId('rail-search')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/tv/search');
  await expect(page.getByTestId('key-a')).toBeFocused();
  await typeOnScreen(page, 'never gonna give you up');
  await expect(page.getByTestId('tv-query')).toHaveText('never gonna give you up');
  await dpadTo(page, 'key-search');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/tv/search?q=never+gonna+give+you+up');
  await expect(focusedCard(page)).toBeVisible({ timeout: 45_000 });
  const result = await focusedId(page);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(`/tv/watch?v=${result?.split(':')[1]}`);
  await playAndSeek(page);
  await page.keyboard.press('Backspace');
  await expect(page).toHaveURL('/tv/search?q=never+gonna+give+you+up');
  await expect.poll(() => focusedId(page)).toBe(result);
});
