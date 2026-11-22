import { describe, expect, it } from 'vitest';
import type { VideoCard } from '../src/types.js';
import { toCards } from '../src/yt/cards.js';
import { toChapters, toHashtags } from '../src/yt/chapters.js';
import { fixture } from './fixtures.js';

describe('related cards of the watch-next column', () => {
  it('read views and age from the row below the channel', () => {
    const cards = toCards(fixture('related')) as VideoCard[];
    expect(cards.length).toBe(3);
    for (const c of cards) {
      expect(c.channel?.name).toMatch(/\S/);
      expect(c.views).toMatch(/\d/);
      expect(c.published).toMatch(/hace/);
      expect(c.snippet).toBeUndefined();
    }
  });
});

describe('chapters', () => {
  it('reads the description chapters of the player bar', () => {
    const overlays = { decorated_player_bar: { player_bar: { markers_map: fixture('chapters') } } };
    const chapters = toChapters(overlays);
    expect(chapters?.map((c) => [c.title, c.start])).toEqual([
      ['Introducción', 0],
      ['Instalar Python y PyCharm', 105],
      [expect.any(String), expect.any(Number)],
    ]);
    expect(chapters?.[0]?.thumbnail).toMatch(/^https:\/\/i\.ytimg\.com/);
  });

  it('is undefined without markers, and skips a chapter without title or start', () => {
    expect(toChapters(undefined)).toBeUndefined();
    const bad = [{ value: { chapters: [{ title: { text: 'x' } }, { time_range_start_millis: 5 }] } }];
    expect(toChapters({ decorated_player_bar: { player_bar: { markers_map: bad } } })).toBeUndefined();
  });
});

describe('hashtags', () => {
  it('splits the super title into hashtags', () => {
    expect(toHashtags({ text: '#A #B  extra' })).toEqual(['#A', '#B']);
    expect(toHashtags(undefined)).toBeUndefined();
  });
});
