import { expect, test } from '@playwright/test';

test('the ⋮ menu switches between YouTube dark and light backgrounds', async ({ page }) => {
  await page.goto('/');
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await bg()).toBe('rgb(15, 15, 15)');
  await page.getByTestId('settings-button').click();
  await page.getByRole('menuitem', { name: /^Aspecto/ }).click();
  await page.getByRole('menuitemradio', { name: 'Tema claro' }).click();
  expect(await bg()).toBe('rgb(255, 255, 255)');
  await page.reload();
  expect(await bg()).toBe('rgb(255, 255, 255)');
});

test('the hamburger collapses the 240px guide into the 72px mini-guide', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('guide')).toHaveCSS('width', '240px');
  await page.getByTestId('guide-button').click();
  await expect(page.getByTestId('guide')).toHaveCount(0);
  await expect(page.getByTestId('mini-guide')).toHaveCSS('width', '72px');
});

test('the masthead carries our own logo and a search box', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.masthead .wordmark')).toHaveText('Clearplay');
  await page.getByRole('searchbox').or(page.getByPlaceholder('Buscar')).fill('lofi');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/results\?search_query=lofi/);
});

test('the interface speaks English when asked', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('settings-button').click();
  await page.getByRole('menuitem', { name: /^Idioma de visualización/ }).click();
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await expect(page.getByPlaceholder('Search')).toBeVisible();
});
