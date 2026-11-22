import { describe, expect, it } from 'vitest';
import { actionFor, clamp, formatTime } from '../src/lib/time';

describe('player helpers', () => {
  it('formats a clock like YouTube', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(75.9)).toBe('1:15');
    expect(formatTime(3725)).toBe('1:02:05');
    expect(formatTime(NaN)).toBe('0:00');
    expect(formatTime(-3)).toBe('0:00');
  });

  it('clamps', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-1, 0, 1)).toBe(0);
  });

  it('maps YouTube keyboard shortcuts, case-insensitively', () => {
    expect(actionFor('K')).toBe('toggle');
    expect(actionFor(' ')).toBe('toggle');
    expect(actionFor('ArrowRight')).toBe('fwd5');
    expect(actionFor('x')).toBeUndefined();
  });
});
