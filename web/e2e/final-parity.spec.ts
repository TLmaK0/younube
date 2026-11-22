import { expect, test, type Page } from '@playwright/test';

// Issue #43, the final side-by-side pass against youtube.com: the poster, the phone-width player and
// masthead, the transcript; and two leftovers of #35 on the channel page.
const RICK = '/watch?v=dQw4w9WgXcQ';
const NASA = '/channel/UCLA_DiR1FfKNvjuUpBHmylQ';
const PLAYED = '[data-testid="player"], .player-failure [data-reason]';

// The datacenter IP may meet YouTube's bot wall: the player then names it, and there is no <video>.
async function playerOrWall(page: Page): Promise<boolean> {
  await expect(page.locator(PLAYED).first()).toBeVisible({ timeout: 45_000 });
  if (await page.getByTestId('player').count()) return true;
  await expect(page.locator('.player-failure [data-reason]')).toHaveAttribute('data-reason', 'bot_check');
  return false;
}

test('the player shows the video thumbnail as poster until the first frame', async ({ page }) => {
  await page.goto(RICK);
  if (!(await playerOrWall(page))) return;
  await expect(page.locator('.player video')).toHaveAttribute(
    'poster',
    /^https:\/\/i\.ytimg\.com\/vi(_webp)?\/dQw4w9WgXcQ\/(maxresdefault|hqdefault)\.(jpg|webp)/,
  );
});

test.describe('at phone width', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true });

  test('the player is edge to edge and every visible control fits the screen', async ({ page }) => {
    await page.goto(RICK);
    const played = await playerOrWall(page);
    const box = await page.locator('.player').first().boundingBox();
    expect(box).toMatchObject({ x: 0, width: 390 });
    if (!played) return;
    const outside = await page.locator('.player .controls button').evaluateAll((buttons) =>
      buttons
        .map((b) => ({ label: b.getAttribute('aria-label'), r: b.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && (r.left < 0 || r.right > window.innerWidth))
        .map(({ label }) => label),
    );
    expect(outside).toEqual([]);
    await expect(page.locator('.player').getByRole('button', { name: /Pantalla completa/ })).toBeVisible();
    await expect(page.locator('.player').getByRole('button', { name: /Configuración/ })).toBeVisible();
    await expect(page.getByTestId('miniplayer-button')).toBeHidden();
  });

  test('the masthead shows the wordmark and a search button that opens a full-width field', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('.masthead .wordmark')).toBeVisible();
    await expect(page.locator('.masthead input[name="search_query"]')).toBeHidden();
    await page.getByTestId('narrow-search').click();
    const field = page.locator('.masthead input[name="search_query"]');
    await expect(field).toBeFocused();
    await expect(page.getByTestId('narrow-back')).toBeVisible();
    await expect(page.locator('.masthead .wordmark')).toBeHidden();
    const form = await page.locator('.masthead form.search').boundingBox();
    expect(form?.width).toBeGreaterThan(390 - 16 - 40 - 8 - 48 - 4);
    await page.getByTestId('narrow-back').click();
    await expect(field).toBeHidden();
    await page.getByTestId('narrow-search').click();
    await field.fill('lofi');
    await field.press('Enter');
    await expect(page).toHaveURL(/\/results\?search_query=lofi/);
    await expect(page.locator('.masthead .wordmark')).toBeVisible();
  });
});

test('"Mostrar transcripción" lists timestamped lines that seek the video', async ({ page }) => {
  await page.goto(RICK);
  await page.getByTestId('description').click();
  await page.getByTestId('transcript-open').click();
  const panel = page.getByTestId('transcript-panel');
  await expect(panel).toBeVisible();
  await expect(panel.locator('.transcript-line, [data-reason]').first()).toBeVisible({ timeout: 45_000 });
  if (await panel.locator('[data-reason]').count()) {
    await expect(panel.locator('[data-reason]')).toHaveAttribute('data-reason', 'bot_check');
    return;
  }
  const lines = panel.locator('.transcript-line');
  expect(await lines.count()).toBeGreaterThanOrEqual(10);
  await expect(lines.nth(0).locator('.transcript-time')).toHaveText(/^\d+:\d{2}$/);
  if (!(await playerOrWall(page))) return;
  const line = lines.nth(6);
  const start = Number(await line.getAttribute('data-start'));
  await line.click();
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLVideoElement>('.player video')?.currentTime))
    .toBeGreaterThanOrEqual(start - 0.5);
  const now = await page.evaluate(
    () => document.querySelector<HTMLVideoElement>('.player video')?.currentTime,
  );
  expect(now).toBeLessThan(start + 5);
  await panel.getByRole('button', { name: 'Cerrar transcripción' }).click();
  await expect(panel).toBeHidden();
});

test('a channel grid fits 4 cards a row in the 1070 px column, home keeps 3', async ({ page }) => {
  await page.goto(`${NASA}?tab=videos`);
  const cards = page.getByTestId('grid-video');
  await expect(cards.nth(4)).toBeVisible({ timeout: 30_000 });
  const tops = await cards.evaluateAll((els) => els.slice(0, 8).map((e) => e.getBoundingClientRect().top));
  expect(tops.filter((t) => t === tops[0]).length).toBe(4);
  await page.goto('/');
  const home = page.getByTestId('grid-video');
  await expect(home.nth(3)).toBeVisible({ timeout: 30_000 });
  const homeTops = await home.evaluateAll((els) => els.slice(0, 6).map((e) => e.getBoundingClientRect().top));
  expect(homeTops.filter((t) => t === homeTops[0]).length).toBe(3);
});

test('the channel home shows its "Other channels" shelf as channel tiles', async ({ page }) => {
  await page.goto(NASA);
  const shelf = page.getByTestId('channel-shelf').filter({ hasText: 'Other NASA Channels' });
  await shelf.scrollIntoViewIfNeeded({ timeout: 30_000 });
  const tiles = shelf.getByTestId('row-channel');
  expect(await tiles.count()).toBeGreaterThanOrEqual(5);
  await expect(tiles.first().locator('img.avatar')).toBeVisible();
  await expect(tiles.first().locator('.meta')).toContainText('suscriptores');
});
