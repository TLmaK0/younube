import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { relatedPage } from '../src/watch.js';
import { toVideoDetails } from '../src/yt/video.js';

const video = JSON.parse(readFileSync(new URL('./fixtures/video.json', import.meta.url), 'utf8')) as {
  items: unknown[];
  related: unknown[];
};
const [basic, primary, secondary] = video.items;

describe('toVideoDetails on a real getInfo', () => {
  const details = toVideoDetails(
    { basic, primary, secondary },
    relatedPage({
      watch_next_feed: video.related,
      getWatchNextContinuation: async () => ({ getWatchNextContinuation: async () => ({}) as never }),
    }).items,
  );

  it('reads title, counts, dates and the full description', () => {
    expect(details).toMatchObject({
      id: 'dQw4w9WgXcQ',
      viewCount: 1839788272,
      likes: 19515013,
      published: '25 oct 2009',
      relative: 'hace 17 a',
      live: false,
    });
    expect(details.title).toContain('Never Gonna Give You Up');
    expect(details.views).toContain('visualizaciones');
    expect(details.shortViews).toBe('1839\u00a0M de visualizaciones');
    expect(details.description).toContain('Line two');
    expect(details.hashtags).toEqual(['#OfficialMusicVideo', '#NeverGonnaGiveYouUp', '#RickAstleyNever']);
  });

  it('names the largest thumbnail as the poster', () => {
    expect(details.thumbnail).toBe('https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg');
  });

  it('reads the channel with avatar and subscribers', () => {
    expect(details.channel).toMatchObject({ id: 'UCuAXFkgsw1L7xaCfnd5JJOw', name: 'Rick Astley' });
    expect(details.channel.subscribers).toContain('suscriptores');
    expect(details.channel.avatar).toMatch(/^https:\/\/yt3/);
  });

  it('maps the related feed into cards', () => {
    expect(details.related.length).toBeGreaterThanOrEqual(5);
    expect(details.related.every((c) => c.id)).toBe(true);
  });

  it('falls back to basic_info when the richer parts are missing', () => {
    const bare = toVideoDetails(
      {
        basic: {
          id: 'x',
          title: 'T',
          author: 'A',
          channel_id: 'C',
          short_description: 'S',
          view_count: null,
        },
        primary: { view_count: { extra_short_view_count: { text: '1 M' } } },
        secondary: undefined,
      },
      [],
    );
    expect(bare).toMatchObject({
      id: 'x',
      title: 'T',
      description: 'S',
      viewCount: undefined,
      compactViews: '1 M',
      channel: { id: 'C', name: 'A' },
    });
  });
});

describe('watch routes without the network', () => {
  const app = () => buildApp(loadConfig({ WEB_DIST: '/nonexistent' }));

  it('refuses ids that are not video ids and unknown continuations', async () => {
    expect((await (await app()).inject('/api/video/..%2Fx')).json()).toEqual({ error: 'bad_request' });
    expect((await (await app()).inject('/api/comments/bad')).json()).toEqual({ error: 'bad_request' });
    expect((await (await app()).inject('/api/comments/aaaaaaaaaaa?cont=nope')).json()).toEqual({
      error: 'expired',
    });
    expect((await (await app()).inject('/api/related?cont=nope')).json()).toEqual({ error: 'expired' });
    expect((await (await app()).inject('/api/replies?cont=nope')).json()).toEqual({ error: 'expired' });
    expect((await (await app()).inject('/api/comments/aaaaaaaaaaa?sort=evil')).json()).toEqual({
      error: 'bad_request',
    });
  });
});
