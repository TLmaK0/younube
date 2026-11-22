import { expect, test, type Page } from '@playwright/test';

// Channel page parity with youtube.com/@NASA (issue #35), on the real channel.
const NASA = '/channel/UCLA_DiR1FfKNvjuUpBHmylQ';

async function open(page: Page, query = '') {
  await page.goto(`${NASA}${query}`);
  await expect(page.getByTestId('channel-name')).toContainText('NASA');
}

test('the page is a centred column of at most 1284 px, with the verified badge', async ({ page }) => {
  await open(page);
  const frame = await page.locator('.channel-frame').boundingBox();
  const column = await page.locator('.channel').boundingBox();
  if (!frame || !column) throw new Error('no layout box');
  expect(column.width).toBeLessThanOrEqual(1284);
  expect(column.width).toBe(1070); // 1440x900 with the guide open, as on youtube.com
  const left = column.x - frame.x;
  const right = frame.x + frame.width - (column.x + column.width);
  expect(Math.abs(left - right)).toBeLessThanOrEqual(1);
  await expect(page.getByTestId('channel-verified')).toBeVisible();
});

test('"...más" opens the About dialog with the links and the joined date', async ({ page }) => {
  await open(page);
  await expect(page.getByTestId('channel-more-links')).toContainText(/y \d+ enlaces? más/);
  await page.getByTestId('channel-description').click();
  const dialog = page.getByTestId('about-dialog');
  await expect(dialog).toBeVisible();
  expect(await dialog.getByTestId('about-links').locator('li').count()).toBeGreaterThanOrEqual(1);
  await expect(dialog.getByTestId('about-info')).toContainText(/\d{4}/);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('a home shelf is a horizontal row that scrolls with its › button', async ({ page }) => {
  await open(page);
  const shelf = page.getByTestId('channel-shelf').first();
  const row = shelf.getByTestId('shelf-row');
  expect(await row.evaluate((el) => el.scrollLeft)).toBe(0);
  await shelf.getByTestId('shelf-next').click();
  await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect(shelf.getByTestId('shelf-prev')).toBeVisible();
});

test('the Publicaciones tab lists the posts', async ({ page }) => {
  await open(page);
  await page.getByRole('tab', { name: 'Publicaciones' }).click();
  await expect.poll(() => page.getByTestId('channel-post').count(), { timeout: 30_000 }).toBeGreaterThan(0);
});

test('the search icon finds a video inside the channel', async ({ page }) => {
  await open(page);
  await page.locator('.channel-tabs').getByRole('button', { name: 'Buscar' }).click();
  await page.getByTestId('channel-search-input').fill('artemis');
  await page.getByTestId('channel-search-input').press('Enter');
  await expect(page).toHaveURL(/query=artemis/);
  const results = page.getByTestId('channel-results').getByTestId('result-video');
  await expect.poll(() => results.count(), { timeout: 30_000 }).toBeGreaterThan(0);
});

test("the Vídeos tab's Populares chip changes the first video", async ({ page }) => {
  await open(page, '?tab=videos');
  const firstVideo = page.getByTestId('grid-video').first();
  await expect(firstVideo).toBeVisible({ timeout: 30_000 });
  const latest = await firstVideo.getAttribute('href');
  await page.getByRole('tab', { name: 'Populares' }).click();
  await expect(page).toHaveURL(/sort=popular/);
  await expect.poll(() => firstVideo.getAttribute('href'), { timeout: 30_000 }).not.toBe(latest);
});
