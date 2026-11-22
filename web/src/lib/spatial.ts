// Spatial navigation for the TV interface: given where focus is and a D-pad direction, pick the
// nearest focusable box that lies in that direction. Pure geometry, so it is unit-tested; the hook
// in web/src/tv only measures the DOM and moves focus.
export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Axis {
  /** distance from `from` to `to` along the direction; negative when `to` is behind */
  ahead: (from: Box, to: Box) => number;
  /** the gap between both boxes across the direction, 0 when they overlap */
  across: (from: Box, to: Box) => number;
  /** how far apart the centres are across the direction: breaks ties between overlapping boxes */
  offset: (from: Box, to: Box) => number;
}

const right = (b: Box) => b.left + b.width;
const bottom = (b: Box) => b.top + b.height;
const centerX = (b: Box) => b.left + b.width / 2;
const centerY = (b: Box) => b.top + b.height / 2;
const gap = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, b0 - a1, a0 - b1);
const gapX = (a: Box, b: Box) => gap(a.left, right(a), b.left, right(b));
const gapY = (a: Box, b: Box) => gap(a.top, bottom(a), b.top, bottom(b));

// "Ahead" is measured between centres (a scaled, focused card overlaps its neighbours, so edges
// lie); the score then uses the edge gap so a big box next to a small one is still "near".
const offsetY = (a: Box, b: Box) => Math.abs(centerY(a) - centerY(b));
const offsetX = (a: Box, b: Box) => Math.abs(centerX(a) - centerX(b));
const axes: Record<Direction, Axis> = {
  right: { ahead: (a, b) => centerX(b) - centerX(a), across: gapY, offset: offsetY },
  left: { ahead: (a, b) => centerX(a) - centerX(b), across: gapY, offset: offsetY },
  down: { ahead: (a, b) => centerY(b) - centerY(a), across: gapX, offset: offsetX },
  up: { ahead: (a, b) => centerY(a) - centerY(b), across: gapX, offset: offsetX },
};

const edgeGap = (dir: Direction, a: Box, b: Box) =>
  dir === 'left' || dir === 'right' ? gapX(a, b) : gapY(a, b);

// Leaving the row or column costs more than going further along it: YouTube's TV app keeps you
// in the row you are in.
const ACROSS_WEIGHT = 3;
const OFFSET_WEIGHT = 0.1;

export function score(dir: Direction, from: Box, to: Box): number {
  const axis = axes[dir];
  if (axis.ahead(from, to) <= 1) return Infinity;
  return (
    edgeGap(dir, from, to) + ACROSS_WEIGHT * axis.across(from, to) + OFFSET_WEIGHT * axis.offset(from, to)
  );
}

/** Index of the best candidate in `dir`, or -1 when there is none. */
export function nearest(from: Box, candidates: Box[], dir: Direction): number {
  let best = -1;
  let bestScore = Infinity;
  candidates.forEach((box, i) => {
    const s = score(dir, from, box);
    if (s < bestScore) [best, bestScore] = [i, s];
  });
  return best;
}
