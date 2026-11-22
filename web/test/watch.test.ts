import { describe, expect, it } from 'vitest';
import type { Card, VideoCard } from '../../server/src/types';
import { filterRelated, preview, relatedChips, repliesKey, SORTS, videosOf } from '../src/lib/watch';

const video = (id: string, channel?: string): VideoCard => ({
  kind: 'video',
  id,
  title: id,
  thumbnail: '',
  live: false,
  channel: channel ? { id: channel, name: channel } : undefined,
});

describe('related chips', () => {
  it('offers "recently watched" only with a history', () => {
    expect(relatedChips(true)).toEqual(['all', 'channel', 'related', 'recent']);
    expect(relatedChips(false)).toEqual(['all', 'channel', 'related']);
  });

  it('keeps videos other than the current one, and "related" drops the owner\'s', () => {
    const cards: Card[] = [
      video('a', 'UC1'),
      video('b', 'UC2'),
      video('cur', 'UC1'),
      { kind: 'short', id: 's', title: '', thumbnail: '' },
    ];
    const videos = videosOf(cards, 'cur');
    expect(videos.map((v) => v.id)).toEqual(['a', 'b']);
    expect(filterRelated(videos, 'related', 'UC1').map((v) => v.id)).toEqual(['b']);
    expect(filterRelated(videos, 'all', 'UC1')).toBe(videos);
  });
});

describe('comments wording', () => {
  it('uses the singular for one reply', () => {
    expect(repliesKey('1')).toBe('watch.reply');
    expect(repliesKey('663')).toBe('watch.replies');
    expect(repliesKey('1,2 K')).toBe('watch.replies');
  });

  it("sorts by top and newest, like YouTube's menu", () => {
    expect(SORTS.map((s) => s.key)).toEqual(['top', 'newest']);
  });
});

describe('description preview', () => {
  it('keeps the first three lines and says whether it cut', () => {
    expect(preview('a\n\nb\nc\nd')).toEqual({ text: 'a\n\nb', cut: true });
    expect(preview('short')).toEqual({ text: 'short', cut: false });
    expect(preview('x'.repeat(300)).text.length).toBe(260);
    expect(preview('one\n')).toEqual({ text: 'one', cut: false });
  });
});
