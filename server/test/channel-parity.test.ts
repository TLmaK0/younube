import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { channel, parseSort, sorted, tabsOf, type Feed } from '../src/channel.js';
import { channelPosts, channelSearch, morePosts } from '../src/channelFeeds.js';
import { loadConfig } from '../src/config.js';
import { toAbout, unwrapRedirect } from '../src/yt/about.js';
import { channelCards } from '../src/yt/channelCards.js';
import { featuredVideo, toChannelHeader, toShelves } from '../src/yt/channel.js';
import { useYoutubeForTests } from '../src/yt/client.js';
import { toPosts } from '../src/yt/posts.js';
import { fixture } from './fixtures.js';

const data = JSON.parse(readFileSync(new URL('./fixtures/channel-parity.json', import.meta.url), 'utf8')) as {
  image: unknown;
  about: unknown;
  posts: unknown[];
  home: unknown[];
};
const NASA = 'UCLA_DiR1FfKNvjuUpBHmylQ';
const [header] = fixture('channel') as [{ content: Record<string, unknown> }];

let restore: () => void = () => undefined;
afterEach(() => restore());

describe('channel parity mapping on real captures', () => {
  it('reads the verified tick and the live avatar', () => {
    const live = { ...header, content: { ...header.content, image: data.image } };
    expect(toChannelHeader(NASA, live, undefined)).toMatchObject({
      verified: true,
      liveVideo: 'ROboUHfPUrU',
    });
    expect(toChannelHeader(NASA, undefined, undefined)).toMatchObject({
      verified: false,
      liveVideo: undefined,
    });
  });

  it('maps the About dialog, unwrapping redirect links and dropping linkless entries', () => {
    const about = toAbout(data.about);
    expect(about?.links).toEqual([
      { title: 'nasa.gov', url: 'https://www.nasa.gov', label: 'nasa.gov' },
      { title: 'X', url: 'https://x.com/nasa', label: 'x.com/nasa' },
    ]);
    expect(about).toMatchObject({ joined: 'Se unió el 3 jun 2008', url: 'http://www.youtube.com/@NASA' });
    expect(about?.views).toMatch(/visualizaciones/);
    expect(toAbout({})).toBeUndefined();
  });

  it('keeps non-redirect links and refuses nothing', () => {
    expect(unwrapRedirect('https://example.org/a')).toBe('https://example.org/a');
    expect(unwrapRedirect('/redirect?x=1')).toBeUndefined();
    expect(unwrapRedirect(undefined)).toBeUndefined();
  });

  it('maps text, image and video posts', () => {
    const [text, image, video] = toPosts(data.posts);
    expect(text).toMatchObject({ author: 'NASA', likes: '429', images: [], video: undefined });
    expect(image?.images[0]).toMatch(/^https:\/\/yt3/);
    expect(video?.video).toMatchObject({ kind: 'video', id: 'wJhhSlplzuE' });
    expect(toPosts([{ type: 'BackstagePost' }, { type: 'PostMultiImage', images: [] }])).toEqual([]);
  });

  it('reads the featured video and the shelves with their playlists', () => {
    expect(featuredVideo(data.home)).toMatchObject({ id: '61S764A-TKo', views: '438.900 visualizaciones' });
    const [playlist, videos] = toShelves(data.home);
    expect(playlist).toMatchObject({ title: 'Artemis III', playlist: expect.stringMatching(/^PL/) });
    expect(playlist?.playAll).toMatch(/^[\w-]{11}$/);
    expect(videos).toMatchObject({ title: 'Vídeos', playlist: undefined, playAll: undefined });
  });

  it("reads a channel lockup's own row layout: [[channel], [views, published]] or [[views, published]]", () => {
    const [playlist, videos] = toShelves(data.home).map((s) => s.items[0]);
    expect(playlist).toMatchObject({ views: '67\u00a0K', published: 'hace 5 m', snippet: undefined });
    expect(playlist?.kind === 'video' && playlist.channel?.name).toBe('NASA Video');
    expect(videos).toMatchObject({ views: '82\u00a0K', published: 'hace 5 d', channel: undefined });
    expect(channelCards([{ type: 'LockupView' }, { type: 'Nope' }])).toEqual([]);
  });
});

const feed = (id: string, filters: string[] = []): Feed => ({
  videos: [{ type: 'Video', video_id: id, title: { text: id } }],
  filters,
  applyFilter: async (name) => feed(name),
  getContinuation: async () => feed(id),
});

const fakeChannel = {
  has_videos: true,
  has_community: true,
  has_search: true,
  header,
  getVideos: async () => feed('latest', ['Más recientes', 'Populares', 'Más antiguos']),
  getPlaylists: async () => feed('pl'),
  getAbout: async () => data.about,
  getCommunity: async () => ({
    posts: data.posts,
    has_continuation: true,
    getContinuation: async () => ({}),
  }),
  search: async (q: string) => feed(q),
};

describe('channel parity over a fake InnerTube', () => {
  it('lists only the tabs the channel has and sorts by chip position', async () => {
    expect(tabsOf({ has_videos: true, has_community: true })).toEqual(['home', 'videos', 'posts']);
    expect(parseSort('popular')).toBe('popular');
    expect(parseSort('x')).toBe('latest');
    const f = feed('a', ['A', 'B', 'C']);
    expect(await sorted(f, 'latest')).toBe(f);
    expect(await sorted(f, 'oldest')).toMatchObject({ filters: [] });
    expect(await sorted(feed('a'), 'popular')).toMatchObject({ filters: [] });
  });

  it('serves the home tab with its About, a sorted tab and an unsortable one', async () => {
    restore = useYoutubeForTests({ getChannel: async () => fakeChannel });
    const home = await channel(NASA, 'home');
    expect(home.header).toMatchObject({ searchable: true, tabs: ['home', 'videos', 'posts'] });
    expect(home.header.about?.links.length).toBe(2);
    const popular = await channel(NASA, 'videos', 'popular');
    expect(popular).toMatchObject({ sortable: true });
    expect(popular.items[0]?.id).toBe('Populares');
    expect(await channel(NASA, 'playlists')).toMatchObject({ sortable: false });
  });

  it('pages posts and searches inside the channel', async () => {
    restore = useYoutubeForTests({ getChannel: async () => fakeChannel });
    const posts = await channelPosts(NASA);
    expect(posts.items.length).toBe(3);
    expect((await morePosts(String(posts.continuation))).items).toEqual([]);
    expect((await channelSearch(NASA, ' artemis ')).items[0]?.id).toBe('artemis');
    await expect(channelSearch(NASA, '  ')).rejects.toMatchObject({ reason: 'bad_request' });
  });

  it('answers a channel without posts or search, and unknown tokens, by reason', async () => {
    restore = useYoutubeForTests({
      getChannel: async () => ({ ...fakeChannel, has_community: false, has_search: false }),
    });
    expect(await channelPosts(NASA)).toEqual({ items: [] });
    await expect(channelSearch(NASA, 'x')).rejects.toMatchObject({ reason: 'not_found' });
    const app = await buildApp(loadConfig({ WEB_DIST: '/nonexistent' }));
    expect((await app.inject('/api/channel-posts-more?cont=x')).json()).toEqual({ error: 'expired' });
    expect((await app.inject(`/api/channel-search/${NASA}?q=`)).json()).toEqual({ error: 'bad_request' });
    expect((await app.inject(`/api/channel-posts/${NASA}`)).json()).toEqual({ items: [] });
  });
});
