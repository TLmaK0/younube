import { describe, expect, it } from 'vitest';
import { toCards } from '../src/yt/cards.js';
import { fixture } from './fixtures.js';

describe('toCards on the classic format (A/B against LockupView)', () => {
  const cards = toCards(fixture('search-classic'));

  it('maps a classic video with duration, short views, age and channel', () => {
    expect(cards[0]).toMatchObject({
      kind: 'video',
      id: 'n61ULEU7CO0',
      duration: '6:10:58',
      views: '58 M',
      published: 'hace 4 a',
      live: false,
      channel: { id: 'UCSJ4gkVC6NrvII8umztf0Ow', name: 'Lofi Girl', verified: true },
    });
  });

  it('marks a live video', () => {
    expect(cards[1]).toMatchObject({ kind: 'video', id: 'rFZHOHl-L8A', live: true, duration: undefined });
  });

  it('drops the official card and maps the channel reading its swapped count fields', () => {
    expect(cards).toHaveLength(3);
    expect(cards[2]).toMatchObject({
      kind: 'channel',
      id: 'UCLA_DiR1FfKNvjuUpBHmylQ',
      name: 'NASA',
      handle: '@NASA',
      subscribers: '15,1 M de suscriptores',
    });
    expect(cards[2]?.kind === 'channel' && cards[2].avatar).toMatch(/^https:\/\/yt3/);
  });

  it('tolerates a video without author or thumbnails and a channel without id', () => {
    expect(toCards([{ type: 'Video', video_id: 'v' }, { type: 'Channel' }, { type: 'Video' }])).toEqual([
      {
        kind: 'video',
        id: 'v',
        title: '',
        thumbnail: 'https://i.ytimg.com/vi/v/hqdefault.jpg',
        duration: undefined,
        views: undefined,
        published: undefined,
        live: false,
        channel: undefined,
        snippet: undefined,
      },
    ]);
  });
});

describe("toCards on a channel home's GridChannel tiles", () => {
  it('maps the tile to a channel card with avatar and subscribers', () => {
    expect(toCards(fixture('grid-channel'))).toEqual([
      {
        kind: 'channel',
        id: 'UC9SM7V7J1pAhPabOUST01fw',
        name: 'Learn With NASA',
        avatar:
          'https://yt3.googleusercontent.com/zl6yf_hAtlizP1-sd6QSpFVqbab8Px-e67XRDAk5jBkymDxGEoB71CpFZF6VoC8hvznctp7Hkg=s176-c-k-c0x00ffffff-no-rj-mo',
        subscribers: '66,2 K suscriptores',
      },
    ]);
  });

  it('drops a tile without an id', () => {
    expect(toCards([{ type: 'GridChannel', author: { name: 'x' } }])).toEqual([]);
  });
});
