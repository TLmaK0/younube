import { describe, expect, it } from 'vitest';
import { nearest, score, type Box } from '../src/lib/spatial';

const box = (left: number, top: number, width = 100, height = 60): Box => ({ left, top, width, height });

// A rail on the left and two rows of cards, the second row offset by half a card.
const rail = [box(0, 100, 80, 60), box(0, 200, 80, 60), box(0, 300, 80, 60)] as const;
const row1 = [box(200, 100), box(320, 100), box(440, 100)] as const;
const row2 = [box(260, 300), box(400, 300)] as const;
const all = [...rail, ...row1, ...row2];

describe('spatial navigation', () => {
  it('moves along a row to the next card in that direction', () => {
    expect(all[nearest(row1[0], all, 'right')]).toBe(row1[1]);
    expect(all[nearest(row1[2], all, 'left')]).toBe(row1[1]);
  });

  it('leaves the first card of a row for the rail item beside it', () => {
    expect(all[nearest(row1[0], all, 'left')]).toBe(rail[0]);
  });

  it('goes down to the best aligned card of the next row', () => {
    expect(all[nearest(row1[1], all, 'down')]).toBe(row2[0]);
    expect(all[nearest(row1[2], all, 'down')]).toBe(row2[1]);
    expect(all[nearest(row2[1], all, 'up')]).toBe(row1[2]);
  });

  it('stays inside the rail going up and down', () => {
    expect(all[nearest(rail[0], all, 'down')]).toBe(rail[1]);
    expect(all[nearest(rail[2], all, 'up')]).toBe(rail[1]);
  });

  it('answers -1 when nothing lies in that direction', () => {
    expect(nearest(row1[2], all, 'right')).toBe(-1);
    expect(nearest(rail[0], all, 'up')).toBe(-1);
    expect(nearest(row1[0], [], 'down')).toBe(-1);
  });

  it('ignores the box itself and boxes behind it', () => {
    expect(score('right', row1[1], row1[1])).toBe(Infinity);
    expect(score('down', row2[0], row1[0])).toBe(Infinity);
  });

  it('prefers a card in the same row over a closer one in another row', () => {
    const near = box(330, 240);
    const along = box(500, 100);
    expect(nearest(row1[0], [near, along], 'right')).toBe(1);
  });

  it('copes with a scaled focused card that overlaps its neighbours', () => {
    const focused = box(195, 95, 110, 70);
    expect(all[nearest(focused, all, 'right')]).toBe(row1[1]);
  });
});
