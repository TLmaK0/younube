import { afterEach, describe, expect, it, vi } from 'vitest';
import { aboutRows, linksLine, rowEnds, rowScroll, sortOf, tabsToShow, viewOf } from '../src/lib/channel';
import * as api from '../src/lib/channelApi';

afterEach(() => vi.unstubAllGlobals());

const p = (s: string) => new URLSearchParams(s);

describe('channel view state', () => {
  it('reads the tab, the search and the sort from the URL', () => {
    expect(viewOf(p('tab=posts'))).toBe('posts');
    expect(viewOf(p('tab=../x'))).toBe('home');
    expect(viewOf(p('tab=videos&query=moon'))).toBe('search');
    expect(sortOf(p('sort=oldest'))).toBe('oldest');
    expect(sortOf(p(''))).toBe('latest');
  });

  it("shows the channel's own tabs, or the classic five", () => {
    expect(tabsToShow(['home', 'posts'])).toEqual(['home', 'posts']);
    expect(tabsToShow(undefined)).toEqual(['home', 'videos', 'shorts', 'live', 'playlists']);
  });

  it('summarises the links line', () => {
    const link = { title: 'n', url: 'https://n', label: 'n.gov' };
    expect(linksLine({ links: [link, link, link] })).toEqual({ label: 'n.gov', url: 'https://n', more: 2 });
    expect(linksLine({ links: [] })).toBeUndefined();
    expect(linksLine(undefined)).toBeUndefined();
  });

  it('scrolls a shelf row a page at a time and knows its ends', () => {
    expect(rowScroll(0, 1000, 2500, 1)).toBe(1000);
    expect(rowScroll(1000, 1000, 2500, 1)).toBe(1500);
    expect(rowScroll(500, 1000, 2500, -1)).toBe(0);
    expect(rowEnds(0, 1000, 2500)).toEqual({ start: true, end: false });
    expect(rowEnds(1500, 1000, 2500)).toEqual({ start: false, end: true });
  });
});

describe('channel endpoints', () => {
  it('build the API URLs the server serves', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (u: string) => (urls.push(u), new Response('{"items":[]}')));
    await api.channelTab('@NASA', 'videos');
    await api.channelTab('UCx', 'videos', 'popular');
    await api.channelPosts('UCx');
    await api.channelPostsMore('t');
    await api.channelSearch('UCx', 'moon walk');
    expect(urls).toEqual([
      '/api/channel/@NASA?tab=videos',
      '/api/channel/UCx?tab=videos&sort=popular',
      '/api/channel-posts/UCx',
      '/api/channel-posts-more?cont=t',
      '/api/channel-search/UCx?q=moon+walk',
    ]);
  });
});

describe('the About details', () => {
  it('lists the known rows in order, without the protocol', () => {
    expect(
      aboutRows({ links: [], url: 'http://www.youtube.com/@NASA', joined: 'Se unió', country: 'ES' }),
    ).toEqual([
      ['globe', 'www.youtube.com/@NASA'],
      ['info', 'Se unió'],
      ['place', 'ES'],
    ]);
  });
});
