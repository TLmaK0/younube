import { expect, test, type Page } from '@playwright/test';
import { playsOrBotWall, videoTime } from './support/playback';

const RICK = 'dQw4w9WgXcQ';
// A real video whose description lists chapters (0:00, 1:15, 2:34, 3:19…). Its own streams hit
// YouTube's bot wall from datacenter IPs (measured), so its player is fed RICK's real streams:
// what is under test is the chapters parsed from ITS real description.
const CHAPTERED = 'O0srjKOOR4g';

async function watch(page: Page, id = RICK) {
  await page.goto(`/watch?v=${id}`);
  return playsOrBotWall(page);
}

const seekTo = (page: Page, t: number) =>
  page.evaluate(
    (s) => void ((document.querySelector('.player video') as HTMLVideoElement).currentTime = s),
    t,
  );

test('the CC button toggles a visible caption cue', async ({ page }) => {
  if ((await watch(page)) === 'bot_check') return;
  await seekTo(page, 20);
  await page.getByTestId('player').hover();
  await page.getByTestId('cc').click();
  await expect(page.getByTestId('cc')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('captions').locator('.caption-text').first()).toHaveText(/\S/, {
    timeout: 20_000,
  });
  await page.keyboard.press('c');
  await expect(page.getByTestId('captions')).toHaveCount(0);
  await page.getByTestId('settings').click();
  await page.getByTestId('captions-entry').click();
  await expect(page.getByTestId('captions-list').locator('li')).toContainText(['Desactivados', 'Inglés']);
});

test('chapters cut the progress bar and name the current one', async ({ page }) => {
  await page.route(`**/api/streams/${CHAPTERED}`, (route) =>
    route.continue({ url: route.request().url().replace(CHAPTERED, RICK) }),
  );
  if ((await watch(page, CHAPTERED)) === 'bot_check') return;
  await expect
    .poll(() => page.getByTestId('chapter-segment').count(), { timeout: 30_000 })
    .toBeGreaterThanOrEqual(2);
  await expect(page.getByTestId('chapter-title')).toHaveText(/\S/);
});

test('hovering the bar previews the storyboard frame and the time', async ({ page }) => {
  if ((await watch(page)) === 'bot_check') return;
  const bar = page.getByTestId('progress');
  await page.getByTestId('player').hover();
  const box = { x: 0, y: 0, width: 0, height: 0, ...(await bar.boundingBox()) };
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2);
  const preview = page.getByTestId('seek-preview');
  await expect(preview.locator('.seek-time')).toHaveText(/^1:\d\d$/);
  await expect(preview.locator('.seek-thumb')).toHaveCSS('background-image', /api\/proxy/);
});

test('i opens the miniplayer, which keeps playing while browsing and expands back', async ({ page }) => {
  if ((await watch(page)) === 'bot_check') return;
  await page.keyboard.press('i');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('miniplayer')).toHaveClass(/open/);
  const before = await videoTime(page);
  await page.getByRole('link', { name: 'Suscripciones' }).first().click();
  await expect(page).toHaveURL(/\/feed\/subscriptions$/);
  await page.getByRole('link', { name: 'Inicio' }).first().click();
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(() => videoTime(page)).toBeGreaterThan(before + 1);
  await page.getByTestId('player').hover();
  await page.getByTestId('mini-expand').click();
  await expect(page).toHaveURL(new RegExp(`/watch\\?v=${RICK}$`));
  await expect(page.getByTestId('miniplayer')).not.toHaveClass(/open/);
  expect(await videoTime(page)).toBeGreaterThan(before);
});

test('the autoplay switch persists across a reload, and off it ends on the end screen', async ({ page }) => {
  if ((await watch(page)) === 'bot_check') return;
  await page.getByTestId('player').hover();
  const toggle = page.getByTestId('autoplay');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await page.reload();
  if ((await playsOrBotWall(page)) === 'bot_check') return;
  await expect(page.getByTestId('autoplay')).toHaveAttribute('aria-pressed', 'false');
  await page.evaluate(() => {
    const v = document.querySelector('.player video') as HTMLVideoElement;
    v.currentTime = v.duration - 1;
  });
  await expect
    .poll(() => page.getByTestId('end-card').count(), { timeout: 20_000 })
    .toBeGreaterThanOrEqual(1);
  await expect(page).toHaveURL(new RegExp(`v=${RICK}`));
});
