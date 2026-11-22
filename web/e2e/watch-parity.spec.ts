import { expect, test } from '@playwright/test';

// Issue #28: the watch page against youtube.com — comments header and sort, replies, related
// chips and their views line, description and the action row.

test.beforeEach(async ({ page }) => {
  await page.goto('/watch?v=dQw4w9WgXcQ');
  await expect(page.getByTestId('watch-title')).toContainText('Never Gonna Give You Up', { timeout: 30_000 });
});

test('the comments header counts them and "Más recientes" reloads the list newest first', async ({
  page,
}) => {
  const total = page.getByTestId('comments-total');
  await total.scrollIntoViewIfNeeded();
  await expect(total).toHaveText(/^\d[\d.]* comentarios$/, { timeout: 30_000 });
  const first = page.getByTestId('comment').first().locator('.comment-head');
  await expect(first).toBeVisible();
  const before = await first.textContent();
  await page.getByTestId('comment-sort').click();
  await expect(page.getByRole('menuitemradio', { name: /Destacados/ })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await page.getByRole('menuitemradio', { name: /Más recientes/ }).click();
  await expect(page.locator('section.comments')).toHaveAttribute('data-sort', 'newest');
  await expect(first).not.toHaveText(before ?? '', { timeout: 30_000 });
  await expect(first).toHaveText(/hace \d+ (segundos?|minutos?|horas?|días?)/);
  await expect(total).toHaveText(/comentarios$/);
});

test('a comment opens its replies in place', async ({ page }) => {
  const toggle = page.getByTestId('replies-toggle').first();
  await toggle.scrollIntoViewIfNeeded({ timeout: 30_000 });
  await expect(toggle).toHaveText(/\d.* respuestas?/);
  await expect(page.getByTestId('comment').first().getByRole('button', { name: 'Responder' })).toBeDisabled();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(() => page.getByTestId('reply').count(), { timeout: 30_000 }).toBeGreaterThanOrEqual(1);
  await expect(page.getByTestId('reply').first().locator('.comment-author')).toHaveText(/\S/);
});

test('related cards show "views age" and the "De <canal>" chip lists the channel only', async ({ page }) => {
  await expect
    .poll(() => page.getByTestId('related-views').count(), { timeout: 30_000 })
    .toBeGreaterThanOrEqual(5);
  await expect(page.getByTestId('related-views').first()).toHaveText(/\d.*hace/);
  await expect(page.getByRole('tab', { name: 'Todo' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'De Rick Astley' }).click();
  await expect(page.getByRole('tab', { name: 'De Rick Astley' })).toHaveAttribute('aria-selected', 'true');
  const channels = page.getByTestId('related-channel');
  await expect.poll(() => channels.count(), { timeout: 30_000 }).toBeGreaterThanOrEqual(3);
  for (const name of await channels.allTextContents()) expect(name.trim()).toBe('Rick Astley');
  await page.getByRole('tab', { name: 'Relacionado' }).click();
  await expect.poll(() => page.getByTestId('related').count()).toBeGreaterThanOrEqual(3);
  for (const name of await channels.allTextContents()) expect(name.trim()).not.toBe('Rick Astley');
});

test('the description shows hashtags, opens with "más" and the ⋯ menu offers Guardar and Copiar enlace', async ({
  page,
}) => {
  const description = page.getByTestId('description');
  await expect(description.locator('.tag').first()).toHaveText(/^#\w+/);
  await expect(description.locator('.description-more')).toHaveText('más');
  await description.click();
  await expect(description.getByRole('button', { name: 'Mostrar menos' })).toBeVisible();
  await expect(description.locator('a.link[href^="/hashtag/"]').first()).toHaveText(/^#/);
  await page.getByTestId('share').click();
  await expect(page.getByTestId('share-dialog').locator('input')).toHaveValue(/watch\?v=dQw4w9WgXcQ/);
  await page.keyboard.press('Escape');
  await page.getByTestId('more-actions').click();
  await expect(page.getByTestId('more-menu')).toContainText('Copiar enlace');
  await expect(page.getByTestId('more-menu')).toContainText('Añadir a la cola');
  await page.getByTestId('more-menu').getByText('Guardar').click();
  await expect(page.getByTestId('save-menu')).toContainText('Ver más tarde');
});

test('a video with chapters lists them in the expanded description', async ({ page }) => {
  await page.goto('/watch?v=rfscVS0vtbw');
  await page.getByTestId('description').click({ timeout: 30_000 });
  await expect.poll(() => page.getByTestId('chapters').locator('.chapter').count()).toBeGreaterThanOrEqual(2);
});

test('a related card has the card ⋮ menu', async ({ page }) => {
  const card = page.getByTestId('related').first();
  await card.hover({ timeout: 30_000 });
  await card.getByTestId('card-menu-button').click();
  await expect(page.getByRole('menuitem', { name: 'Añadir a la cola' })).toBeVisible();
});
