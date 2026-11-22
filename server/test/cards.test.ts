import { describe, expect, it } from 'vitest';
import type { VideoCard } from '../src/types.js';
import { toCards } from '../src/yt/cards.js';
import { fixture } from './fixtures.js';

describe('toCards on real search results', () => {
  const cards = toCards(fixture('search'));

  it('maps a LockupView video with channel, views, age and duration', () => {
    expect(cards[0]).toMatchObject({
      kind: 'video',
      id: 'n61ULEU7CO0',
      duration: '6:10:58',
      views: '58\u00a0M',
      published: 'hace 4 a',
      live: false,
      channel: { id: 'UCSJ4gkVC6NrvII8umztf0Ow', name: 'Lofi Girl' },
    });
    const video = cards[0] as VideoCard;
    expect(video.channel?.avatar).toMatch(/^https:\/\/yt3/);
    expect(video.snippet).toContain('Spotify');
  });

  it('flattens a shorts shelf into short cards', () => {
    const shorts = cards.filter((c) => c.kind === 'short');
    expect(shorts.length).toBeGreaterThanOrEqual(5);
    expect(shorts[0]).toMatchObject({ kind: 'short', id: 'H3ONg7SPSWU' });
    expect(shorts[0]?.kind === 'short' && shorts[0].views).toContain('visualizaciones');
  });

  it('maps channel and playlist lockups', () => {
    expect(toCards(fixture('search-channel'))[0]).toMatchObject({
      kind: 'channel',
      id: 'UCLA_DiR1FfKNvjuUpBHmylQ',
      name: 'NASA',
      handle: '@NASA',
      subscribers: '15,1\u00a0M de suscriptores',
    });
    expect(toCards(fixture('search-playlist'))[0]).toMatchObject({
      kind: 'playlist',
      id: 'PLF3eNE6vR-4WsBf8qnJLqBywqX39QczxJ',
      count: '75 vídeos',
      channel: { id: 'UCwkTfp14Sj7o6q9_8ADJpnA', name: 'the bootleg boy 2' },
    });
  });
});

describe('toCards drops what is not content', () => {
  it('drops ad nodes, unknown nodes and lockups without an id or a known type', () => {
    const nodes = [
      { type: 'AdSlot', content: { type: 'InFeedAdLayout' } },
      { type: 'SearchPyv', ads: [] },
      { type: 'LockupView', content_type: 'VIDEO' },
      { type: 'LockupView', content_id: 'x', content_type: 'MOVIE' },
      { type: 'ShortsLockupView' },
      'not a node',
    ];
    expect(toCards(nodes)).toEqual([]);
  });

  it('marks live videos and leaves their duration empty, with a fallback thumbnail', () => {
    const live = {
      type: 'RichItem',
      content: {
        type: 'LockupView',
        content_id: 'abc',
        content_type: 'VIDEO',
        content_image: {
          overlays: [{ badges: [{ text: 'EN DIRECTO', badge_style: 'THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE' }] }],
        },
      },
    };
    expect(toCards([live])[0]).toMatchObject({ id: 'abc', live: true, duration: undefined, title: '' });
    expect(toCards([live])[0]).toMatchObject({ thumbnail: 'https://i.ytimg.com/vi/abc/hqdefault.jpg' });
  });

  it('unwraps rich shelves, reel shelves and item sections', () => {
    const short = { type: 'ShortsLockupView', on_tap_endpoint: { payload: { videoId: 's1' } } };
    const nodes = [
      { type: 'RichShelf', contents: [short] },
      { type: 'ReelShelf', items: [short] },
      { type: 'ItemSection', contents: [short] },
      { type: 'RichSection', content: short },
    ];
    expect(toCards(nodes).map((c) => c.id)).toEqual(['s1', 's1', 's1', 's1']);
    expect(toCards(nodes)[0]).toMatchObject({
      thumbnail: 'https://i.ytimg.com/vi/s1/oardefault.jpg',
      title: '',
    });
  });
});
