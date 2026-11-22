import { expect, test } from '@playwright/test';
import { dpadTo } from './tvDpad';

// Issue #25: how a TV gets to /tv, and how it leaves it.
test.use({ viewport: { width: 1920, height: 1080 } });

const bravia =
  'Mozilla/5.0 (Linux; Android 12; BRAVIA 4K VH2 Build/STT1.211025.001.Z4; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.6099.230 Mobile Safari/537.36';

test.describe('on a TV', () => {
  test.use({ userAgent: bravia });

  test('/ lands on /tv', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL('/tv');
    await expect(page.getByTestId('tv-rail')).toBeVisible();
  });

  test('settings lead to the desktop interface, and / then stays on it', async ({ page }) => {
    await page.goto('/tv/settings');
    await expect(page.getByTestId('setting-theme')).toBeFocused();
    await dpadTo(page, 'setting-desktop');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/?tv=0');
    await page.goto('/');
    await expect(page).toHaveURL('/');
    await expect(page.getByTestId('home')).toBeVisible();
  });
});

test('a desktop browser stays on /, and ?tv=1 opens the TV interface', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page).toHaveURL('/');
  await page.goto('/?tv=1');
  await expect(page).toHaveURL('/tv');
});

test('"Cambiar servidor" only exists inside the Android TV app, and calls it', async ({ page }) => {
  await page.goto('/tv/settings');
  await expect(page.getByTestId('setting-theme')).toBeFocused();
  await expect(page.getByTestId('setting-server')).toHaveCount(0);
  await page.addInitScript(() => {
    const w = window as unknown as { Clearplay: object; serverChanges: number };
    w.serverChanges = 0;
    w.Clearplay = { changeServer: () => (w.serverChanges += 1) };
  });
  await page.reload();
  await dpadTo(page, 'setting-server');
  await page.keyboard.press('Enter');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { serverChanges: number }).serverChanges))
    .toBe(1);
});

test('the appearance cycles from the TV settings with OK', async ({ page }) => {
  await page.goto('/tv/settings');
  await expect(page.getByTestId('setting-theme')).toBeFocused();
  await expect(page.getByTestId('setting-theme')).toHaveText('Aspecto: tema del dispositivo');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('setting-theme')).toHaveText('Aspecto: oscuro');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});
