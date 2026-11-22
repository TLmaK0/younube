import { afterEach, describe, expect, it } from 'vitest';
import { home, interleave, parseChip } from '../src/home.js';
import type { Card } from '../src/types.js';
import { useYoutubeForTests } from '../src/yt/client.js';
import { fixture } from './fixtures.js';

let restore: () => void = () => undefined;
afterEach(() => restore());

const v = (id: string, duration: string | undefined = '1:00', live = false): Card => ({
  kind: 'video',
  id,
  title: id,
  thumbnail: '',
  duration,
  live,
});

describe('interleave', () => {
  it('round-robins, drops duplicates, shorts, channels and duration-less videos', () => {
    const a = [v('a1'), v('dup'), { kind: 'short', id: 's', title: '', thumbnail: '' } as Card];
    const b = [v('b1'), v('dup'), v('nodur', '')];
    expect(interleave([a, b], false).map((x) => x.id)).toEqual(['a1', 'b1', 'dup']);
    expect(interleave([], false)).toEqual([]);
  });

  it('keeps live videos, which have no duration, on the live chip', () => {
    expect(interleave([[v('l', '', true)]], true).map((x) => x.id)).toEqual(['l']);
  });
});

describe('home over a fake InnerTube', () => {
  it('merges the chip searches and keeps a continuation', async () => {
    let calls = 0;
    const feed = { results: fixture('search'), has_continuation: true, getContinuation: async () => feed };
    restore = useYoutubeForTests({ search: async () => (calls++, feed) });
    const page = await home('learning');
    // three identical fake searches, deduplicated: the fixture's one video with a duration
    expect(page.items.map((c) => c.id)).toEqual(['n61ULEU7CO0']);
    expect(page.continuation).toBeDefined();
    expect(calls).toBe(3);
    await home('learning');
    expect(calls).toBe(3);
  });

  it('accepts only known chips', () => {
    expect(parseChip('music')).toBe('music');
    expect(parseChip('<x>')).toBe('all');
  });
});
