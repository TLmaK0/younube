import { expect, test, type Locator, type Page } from '@playwright/test';
import type { Card, Page as Results, VideoCard } from '../../server/src/types';

// Issue #36: the results page against youtube.com/results (1440x900, es-ES).
const seconds = (clock: string) => clock.split(':').reduce((total, part) => total * 60 + Number(part), 0);

async function durations(page: Page): Promise<number[]> {
  const badges = page.getByTestId('result-video').locator('.thumb .badge:not(.live)');
  await expect(badges.first()).toBeVisible();
  return (await badges.allInnerTexts()).map(seconds);
}

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error('not laid out');
  return found;
}

async function filter(page: Page, option: string) {
  await page.getByRole('button', { name: 'Filtros de búsqueda' }).click();
  await page.getByRole('dialog').getByRole('button', { name: option, exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

test('results start at the chip bar edge with 500 px thumbnails', async ({ page }) => {
  await page.goto('/results?search_query=lofi+music');
  const thumb = await box(page.getByTestId('result-video').first().locator('.thumb'));
  const chips = await box(page.getByRole('tablist'));
  expect(thumb.width).toBeGreaterThanOrEqual(490);
  expect(Math.abs(thumb.x - chips.x)).toBeLessThanOrEqual(30);
});

test('Filtros: this month and over 20 minutes, kept after a reload', async ({ page }) => {
  await page.goto('/results?search_query=gatos');
  expect(Math.min(...(await durations(page)))).toBeLessThan(20 * 60);
  await filter(page, 'Este mes');
  await expect(page).toHaveURL(/upload_date=month/);
  await filter(page, 'Más de 20 minutos');
  await expect(page).toHaveURL(/duration=over_twenty_mins/);
  await expect.poll(async () => Math.min(...(await durations(page)))).toBeGreaterThanOrEqual(20 * 60);
  await page.reload();
  await expect(page).toHaveURL(/upload_date=month/);
  await expect(page).toHaveURL(/duration=over_twenty_mins/);
  expect(Math.min(...(await durations(page)))).toBeGreaterThanOrEqual(20 * 60);
  await page.getByRole('button', { name: 'Filtros de búsqueda' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Este mes' })).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.getByRole('button', { name: 'Más de 20 minutos' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('tab', { name: 'Todo' })).toHaveAttribute('aria-selected', 'false');
});

test('YouTube chip set; No visto hides a video that is in the history', async ({ page }) => {
  const found = (await (await page.request.get('/api/search?q=lofi%20girl')).json()) as Results<Card>;
  const watched = found.items.find((c): c is VideoCard => c.kind === 'video') as VideoCard;
  expect((await page.request.post('/api/history', { data: watched })).ok()).toBe(true);
  await page.goto('/results?search_query=lofi+girl');
  const tabs = page.getByRole('tablist').getByRole('tab');
  await expect(tabs).toHaveText(['Todo', 'Shorts', 'No visto', 'Vídeos', 'Subidas recientes', 'En directo']);
  const row = page.locator(`[data-testid="result-video"][href^="/watch?v=${watched.id}"]`);
  await expect(row.first()).toBeVisible();
  await page.getByRole('tab', { name: 'No visto' }).click();
  await expect(page).toHaveURL(/unwatched=1/);
  await expect(page.getByTestId('result-video').first()).toBeVisible();
  await expect(row).toHaveCount(0);
});

test('a live row shows the EN DIRECTO badge under its text, not over the thumbnail', async ({ page }) => {
  await page.goto('/results?search_query=lofi+hip+hop+radio');
  await page.getByRole('tab', { name: 'En directo' }).click();
  await expect(page).toHaveURL(/features=live/);
  const row = page
    .getByTestId('result-video')
    .filter({ has: page.getByTestId('live-badge') })
    .first();
  const badge = row.getByTestId('live-badge');
  await expect(badge).toHaveText('EN DIRECTO');
  const [title, pill] = [await box(row.locator('.row-title')), await box(badge)];
  expect(pill.y).toBeGreaterThan(title.y + title.height);
  expect(pill.x).toBeGreaterThanOrEqual(title.x);
  await expect(row.locator('.thumb .badge.live')).toBeHidden();
});

test('a result row keeps its channel avatar and name together at the left (#45)', async ({ page }) => {
  await page.goto('/results?search_query=lofi+music');
  const row = page
    .getByTestId('result-video')
    .filter({ has: page.locator('.row-channel') })
    .first();
  const title = await box(row.locator('.row-title'));
  const avatar = await box(row.locator('.row-channel .avatar').first());
  const name = await box(row.locator('.row-channel').locator(':scope > :not(.avatar)').first());
  expect(Math.abs(avatar.x - title.x)).toBeLessThanOrEqual(2);
  expect(name.x - (avatar.x + avatar.width)).toBeLessThanOrEqual(16);
});
