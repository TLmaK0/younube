import { expect, test, type Page } from '@playwright/test';

const menu = (page: Page) => page.getByTestId('settings-menu');
const bg = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test('the ⋮ menu switches theme and language, toggles Restricted Mode and opens the shortcuts', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByTestId('settings-button').click();
  await menu(page).getByRole('menuitem', { name: 'Aspecto: tema del dispositivo' }).click();
  await menu(page).getByRole('menuitemradio', { name: 'Tema claro' }).click();
  expect(await bg(page)).toBe('rgb(255, 255, 255)');
  await menu(page).getByRole('button', { name: 'Atrás' }).click();
  await menu(page).getByRole('menuitem', { name: 'Modo Restringido: desactivado' }).click();
  await menu(page).getByRole('switch').check();
  await menu(page).getByRole('button', { name: 'Atrás' }).click();
  await expect(menu(page).getByRole('menuitem', { name: 'Modo Restringido: activado' })).toBeVisible();
  await menu(page).getByRole('menuitem', { name: 'Idioma de visualización: Español' }).click();
  await menu(page).getByRole('menuitemradio', { name: 'English' }).click();
  await expect(page.getByPlaceholder('Search')).toBeVisible();
  await menu(page).getByRole('button', { name: 'Back' }).click();
  await menu(page).getByRole('menuitem', { name: 'Keyboard shortcuts' }).click();
  const dialog = page.getByTestId('shortcuts-dialog');
  await expect(dialog).toContainText('Toggle play/pause');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.reload();
  expect(await bg(page)).toBe('rgb(255, 255, 255)');
  await expect(page.getByPlaceholder('Search')).toBeVisible();
});

test('Restricted Mode reaches the search request', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('settings-button').click();
  await menu(page)
    .getByRole('menuitem', { name: /^Modo Restringido/ })
    .click();
  await menu(page).getByRole('switch').check();
  const request = page.waitForRequest((r) => r.url().includes('/api/search?'));
  await page.getByPlaceholder('Buscar').fill('lofi');
  await page.keyboard.press('Enter');
  expect((await request).url()).toContain('restricted=1');
});

test('a search lands in the history shown on the empty box, and can be removed', async ({ page }) => {
  await page.goto('/');
  const box = page.getByPlaceholder('Buscar');
  await box.fill('lofi girl');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/search_query=lofi%20girl/);
  await page.goto('/');
  await page.getByPlaceholder('Buscar').focus();
  const past = page.getByTestId('suggestions').locator('[data-history]');
  await expect(past).toHaveText(/lofi girl/);
  await past.hover();
  await past.getByRole('button', { name: 'Quitar' }).click();
  await expect(past).toHaveCount(0);
});

async function openCardMenu(page: Page, index: number) {
  const card = page.getByTestId('result-video').nth(index);
  await card.hover();
  await card.getByTestId('card-menu-button').click();
  return { card, menu: page.getByRole('menu') };
}

test("a card's ⋮ → Añadir a la cola shows the queue on the next watch page", async ({ page }) => {
  await page.goto('/results?search_query=lofi%20hip%20hop&type=video');
  await expect.poll(() => page.getByTestId('result-video').count(), { timeout: 45_000 }).toBeGreaterThan(3);
  const { card, menu: cardMenu } = await openCardMenu(page, 0);
  const title = (await card.locator('.row-title').textContent()) ?? '';
  await cardMenu.getByRole('menuitem', { name: 'Añadir a la cola' }).click();
  await expect(page.getByTestId('notice')).toHaveText('Se ha añadido a la cola');
  await expect(page).toHaveURL(/\/results/);
  await page.getByTestId('result-video').nth(1).click();
  await expect(page).toHaveURL(/\/watch\?v=/);
  const queue = page.getByTestId('queue');
  await expect(queue).toContainText('Cola');
  await expect(queue).toContainText(title);
  await queue.getByRole('button', { name: 'Borrar la cola' }).click();
  await expect(queue).toHaveCount(0);
});

test("a card's ⋮ → No me interesa removes the card, and Deshacer brings it back", async ({ page }) => {
  await page.goto('/results?search_query=lofi%20hip%20hop&type=video');
  await expect.poll(() => page.getByTestId('result-video').count(), { timeout: 45_000 }).toBeGreaterThan(3);
  const { card, menu: cardMenu } = await openCardMenu(page, 0);
  const href = (await card.getAttribute('href')) ?? '';
  const sameCard = page.locator(`[data-testid="result-video"][href="${href}"]`);
  await cardMenu.getByRole('menuitem', { name: 'No me interesa' }).click();
  await expect(sameCard).toHaveCount(0);
  await page.getByTestId('notice').getByRole('button', { name: 'Deshacer' }).click();
  await expect(sameCard).toHaveCount(1);
});

test('/hashtag/music lists videos under its header', async ({ page }) => {
  await page.goto('/hashtag/music');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('#music');
  await expect
    .poll(() => page.getByTestId('grid-video').count(), { timeout: 45_000 })
    .toBeGreaterThanOrEqual(10);
});
