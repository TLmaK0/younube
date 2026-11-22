import { afterEach, describe, expect, it } from 'vitest';
import { mixShorts, shortsFeed } from '../src/shorts.js';
import type { Card } from '../src/types.js';
import { useYoutubeForTests } from '../src/yt/client.js';
import { fixture } from './fixtures.js';

let restore: () => void = () => undefined;
afterEach(() => restore());

const s = (id: string): Card => ({ kind: 'short', id, title: id, thumbnail: '' });

describe('shorts feed', () => {
  it('interleaves, deduplicates and keeps shorts only', () => {
    const v: Card = { kind: 'video', id: 'v', title: '', thumbnail: '', live: false };
    expect(
      mixShorts([{ items: [s('a'), s('dup')] }, { items: [v, s('dup'), s('b')] }]).map((x) => x.id),
    ).toEqual(['a', 'dup', 'b']);
  });

  it('builds the feed from shorts searches', async () => {
    const feed = { results: fixture('search'), has_continuation: true, getContinuation: async () => feed };
    restore = useYoutubeForTests({ search: async () => feed });
    const page = await shortsFeed();
    expect(page.items.length).toBeGreaterThanOrEqual(5);
    expect(page.items.every((c) => c.kind === 'short')).toBe(true);
  });
});
