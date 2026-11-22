// Where a card's ⋮ menu opens: under the button, right-aligned to it, flipped above when it would
// leave the viewport at the bottom, and never past either side.
export interface Rect {
  top: number;
  bottom: number;
  right: number;
}

export interface Size {
  width: number;
  height: number;
}

const MARGIN = 8;

export function placeMenu(anchor: Rect, viewport: Size, menu: Size): { top: number; left: number } {
  const fitsBelow = anchor.bottom + menu.height <= viewport.height - MARGIN;
  const top = fitsBelow ? anchor.bottom : Math.max(MARGIN, anchor.top - menu.height);
  const left = Math.min(anchor.right - menu.width, viewport.width - menu.width - MARGIN);
  return { top, left: Math.max(MARGIN, left) };
}
