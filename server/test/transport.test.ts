import { afterEach, describe, expect, it } from 'vitest';
import { channel, moreChannel, resolveChannel } from '../src/channel.js';
import { more, search, suggest } from '../src/search.js';
import { comments } from '../src/comments.js';
import { video } from '../src/watch.js';
import { useYoutubeForTests } from '../src/yt/client.js';
import { fixture } from './fixtures.js';

// UNIT tests of the code around the transport, with a fake InnerTube. The real thing is driven
// by server/features (no fakes allowed there).
let restore: () => void = () => undefined;
afterEach(() => restore());

const feed = (items: unknown[], has = true) => {
  const f = {
    results: items,
    videos: items,
    has_continuation: has,
    getContinuation: async () => feed(items, false),
  };
  return f;
};

describe('search over a fake InnerTube', () => {
  it('searches, pages and suggests', async () => {
    restore = useYoutubeForTests({
      search: async () => feed(fixture('search')),
      getSearchSuggestions: async () => ['a', 'b'],
    });
    const page = await search('lofi', { features: ['live'] });
    expect(page.items.length).toBeGreaterThan(5);
    expect((await more(page.continuation as string)).continuation).toBeUndefined();
    expect(await suggest('lo')).toEqual(['a', 'b']);
    await expect(search(' ')).rejects.toMatchObject({ reason: 'bad_request' });
  });
});

describe('watch over a fake InnerTube', () => {
  it('maps a video and its comments, and calls a refused video unavailable', async () => {
    const info = {
      basic_info: { id: 'dQw4w9WgXcQ', title: 'T' },
      watch_next_feed: fixture('search'),
      wn_has_continuation: false,
    };
    restore = useYoutubeForTests({
      getInfo: async () => info,
      getComments: async () => ({ contents: fixture('comments'), getContinuation: async () => ({}) }),
    });
    expect((await video('dQw4w9WgXcQ')).related.length).toBeGreaterThan(5);
    expect((await comments('dQw4w9WgXcQ')).items.length).toBe(3);
    restore();
    restore = useYoutubeForTests({ getInfo: async () => Promise.reject(new Error('private')) });
    await expect(video('dQw4w9WgXcQ')).rejects.toMatchObject({ reason: 'unavailable' });
  });
});

describe('channel over a fake InnerTube', () => {
  const fake = (browseId: string) => ({
    resolveURL: async () => ({ payload: { browseId } }),
    getChannel: async () => ({
      header: {},
      metadata: { title: 'NASA' },
      current_tab: { content: { contents: [] } },
      getVideos: async () => feed(fixture('search')),
      getShorts: async () => feed([]),
      getLiveStreams: async () => feed([]),
      getPlaylists: async () => ({
        playlists: fixture('search-playlist'),
        getContinuation: async () => feed([]),
      }),
    }),
  });

  it('resolves handles, loads every tab and pages on', async () => {
    restore = useYoutubeForTests(fake('UCLA_DiR1FfKNvjuUpBHmylQ'));
    expect(await resolveChannel('@NASA')).toBe('UCLA_DiR1FfKNvjuUpBHmylQ');
    expect((await channel('@NASA', 'home')).shelves).toEqual([]);
    const videos = await channel('UCLA_DiR1FfKNvjuUpBHmylQ', 'videos');
    expect(videos.items.length).toBeGreaterThan(5);
    expect((await moreChannel(videos.continuation as string)).items.length).toBeGreaterThan(5);
    expect((await channel('UCLA_DiR1FfKNvjuUpBHmylQ', 'playlists')).items[0]?.kind).toBe('playlist');
    for (const tab of ['shorts', 'live'] as const)
      expect((await channel('UCLA_DiR1FfKNvjuUpBHmylQ', tab)).items).toEqual([]);
  });

  it('calls a handle that resolves to no channel not_found', async () => {
    restore = useYoutubeForTests(fake('VLsomething'));
    await expect(resolveChannel('@ghost')).rejects.toMatchObject({ reason: 'not_found' });
  });
});
