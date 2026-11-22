import type { VideoCard } from '../../../server/src/types';

// The queue YouTube builds with "Añadir a la cola": local to this browser, played in order on the
// watch page. Its list id in URLs is QUEUE, like WL and LL are for the other local lists.
export const QUEUE = 'TLQUEUE';

export function enqueue(queue: VideoCard[], video: VideoCard): VideoCard[] {
  return queue.some((v) => v.id === video.id) ? queue : [...queue, video];
}

export function dequeue(queue: VideoCard[], id: string): VideoCard[] {
  return queue.filter((v) => v.id !== id);
}

export function isVideoList(v: unknown): v is VideoCard[] {
  return Array.isArray(v) && v.every((x) => typeof x?.id === 'string' && typeof x?.title === 'string');
}

// The queue a watch page shows: an explicit ?list= wins; without one, the local queue if it has
// anything in it, as YouTube keeps its queue across the videos you open.
export function queueIdFor(list: string | null, queued: number): string | null {
  if (list) return list;
  return queued > 0 ? QUEUE : null;
}
