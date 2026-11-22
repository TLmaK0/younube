import { describe, expect, it } from 'vitest';
import type { VideoCard } from '../../server/src/types';
import { nextInQueue } from '../src/lib/queue';

const q = ['a', 'b', 'c'].map(
  (id): VideoCard => ({ kind: 'video', id, title: id, thumbnail: '', live: false }),
);

describe('nextInQueue', () => {
  it('advances, ends, and starts from the top when the current video is not in the queue', () => {
    expect(nextInQueue(q, 'a')).toBe('b');
    expect(nextInQueue(q, 'c')).toBeUndefined();
    expect(nextInQueue(q, 'zz')).toBe('a');
    expect(nextInQueue([], 'a')).toBeUndefined();
  });
});
