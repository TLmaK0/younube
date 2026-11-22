import { describe, expect, it } from 'vitest';
import type { VideoCard } from '../../server/src/types';
import { dequeue, enqueue, isVideoList, QUEUE, queueIdFor } from '../src/lib/localQueue';

const v = (id: string): VideoCard => ({ kind: 'video', id, title: id, thumbnail: '', live: false });

describe('local queue', () => {
  it('appends once and removes by id', () => {
    const q = enqueue(enqueue([v('a')], v('b')), v('a'));
    expect(q.map((x) => x.id)).toEqual(['a', 'b']);
    expect(dequeue(q, 'a').map((x) => x.id)).toEqual(['b']);
  });

  it('recognises a stored list of videos', () => {
    expect(isVideoList([v('a')])).toBe(true);
    expect(isVideoList([{ id: 1 }])).toBe(false);
    expect(isVideoList([null])).toBe(false);
    expect(isVideoList({})).toBe(false);
  });

  it('lets an explicit list win, else plays the local queue when it has videos', () => {
    expect(queueIdFor('PL1', 3)).toBe('PL1');
    expect(queueIdFor(null, 2)).toBe(QUEUE);
    expect(queueIdFor(null, 0)).toBeNull();
  });
});
