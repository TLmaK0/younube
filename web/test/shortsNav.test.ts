import { describe, expect, it } from 'vitest';
import { neighbour, skippable, stepFor } from '../src/lib/shortsNav';

describe('shorts navigation', () => {
  it('moves to neighbours and stops at both ends', () => {
    expect(neighbour(['a', 'b', 'c'], 'b', 1)).toBe('c');
    expect(neighbour(['a', 'b', 'c'], 'b', -1)).toBe('a');
    expect(neighbour(['a'], 'a', 1)).toBeUndefined();
    expect(neighbour(['a', 'b'], 'zz', 1)).toBe('a');
    expect(neighbour(['a', 'b'], 'zz', -1)).toBeUndefined();
  });

  it('reads arrows and wheel gestures, ignoring small wheel moves', () => {
    expect(stepFor('ArrowDown')).toBe(1);
    expect(stepFor('ArrowUp')).toBe(-1);
    expect(stepFor('', 120)).toBe(1);
    expect(stepFor('', -120)).toBe(-1);
    expect(stepFor('', 10)).toBeUndefined();
    expect(stepFor('k')).toBeUndefined();
  });

  it('skips dead shorts but never the sign-in wall', () => {
    expect(skippable('unavailable')).toBe(true);
    expect(skippable('not_found')).toBe(true);
    expect(skippable('bot_check')).toBe(false);
    expect(skippable('network')).toBe(false);
  });
});
