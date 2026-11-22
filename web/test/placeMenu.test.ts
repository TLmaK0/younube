import { describe, expect, it } from 'vitest';
import { placeMenu } from '../src/lib/placeMenu';

const viewport = { width: 1000, height: 800 };
const menu = { width: 200, height: 300 };

describe('placeMenu', () => {
  it('opens under the button, right-aligned', () => {
    expect(placeMenu({ top: 100, bottom: 140, right: 600 }, viewport, menu)).toEqual({ top: 140, left: 400 });
  });

  it('flips above near the bottom and stays inside the sides', () => {
    expect(placeMenu({ top: 700, bottom: 740, right: 100 }, viewport, menu)).toEqual({ top: 400, left: 8 });
    expect(placeMenu({ top: 100, bottom: 140, right: 1100 }, viewport, menu).left).toBe(792);
    expect(placeMenu({ top: 50, bottom: 790, right: 500 }, viewport, menu).top).toBe(8);
  });
});
