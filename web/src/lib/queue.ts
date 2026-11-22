import type { VideoCard } from '../../../server/src/types';

// The video that follows `current` in a queue, or undefined at its end.
export function nextInQueue(queue: VideoCard[], current: string): string | undefined {
  const at = queue.findIndex((v) => v.id === current);
  return at >= 0 ? queue[at + 1]?.id : queue[0]?.id;
}
