import { describe, expect, it } from 'vitest';
import { memo } from '../src/lib/memo';

describe('memo', () => {
  it('shares one promise per key, evicts the oldest and forgets failures', async () => {
    let calls = 0;
    const get = memo(async (k: string) => {
      calls++;
      if (k === 'bad') throw new Error('x');
      return k;
    }, 2);
    expect(await get('a')).toBe('a');
    expect(await get('a')).toBe('a');
    expect(calls).toBe(1);
    await get('b');
    await get('c');
    await get('a');
    expect(calls).toBe(4);
    await expect(get('bad')).rejects.toThrow();
    await Promise.resolve();
    await expect(get('bad')).rejects.toThrow();
    expect(calls).toBe(6);
  });
});
