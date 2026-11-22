import { expect, type Page } from '@playwright/test';

// Helpers for the TV specs. They only ever PRESS KEYS; reading the screen to decide which arrow
// to press is what the person holding the remote does.

export const focusedId = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute('data-tv-id') ?? null);

type Step = 'done' | 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';
type Rect = { top: number; bottom: number; x: number; y: number };

const rects = (page: Page, testId: string) =>
  page.evaluate((id) => {
    const target = document.querySelector(`[data-testid="${id}"]`);
    const current = document.activeElement;
    if (!target || !current || target === current) return undefined;
    const box = (r: DOMRect): Rect => ({
      top: r.top,
      bottom: r.bottom,
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
    });
    return [box(target.getBoundingClientRect()), box(current.getBoundingClientRect())] as const;
  }, testId);

function stepTowards(target: Rect, current: Rect): Step {
  if (target.y < current.top) return 'ArrowUp';
  if (target.y > current.bottom) return 'ArrowDown';
  return target.x < current.x ? 'ArrowLeft' : 'ArrowRight';
}

const nextStep = async (page: Page, testId: string): Promise<Step> => {
  const pair = await rects(page, testId);
  return pair ? stepTowards(...pair) : 'done';
};

/** Walks focus with the arrow keys until the element with `testId` has it. */
export async function dpadTo(page: Page, testId: string): Promise<void> {
  for (let i = 0; i < 40; i++) {
    const step = await nextStep(page, testId);
    if (step === 'done') break;
    await page.keyboard.press(step);
  }
  await expect(page.getByTestId(testId)).toBeFocused();
}

/** Types `text` on the on-screen keyboard: walk to each key, press OK. */
export async function typeOnScreen(page: Page, text: string): Promise<void> {
  for (const char of text) {
    await dpadTo(page, char === ' ' ? 'key-space' : `key-${char}`);
    await page.keyboard.press('Enter');
  }
}
