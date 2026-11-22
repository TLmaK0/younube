import type { VideoCard } from '../../../server/src/types';
import { enqueue } from '../lib/localQueue';
import { useLibrary } from './library';
import { hiddenVideos, localQueue, notify, useLocal } from './local';

const unhide = (id: string) => hiddenVideos.update((h) => h.filter((x) => x !== id));

// What a card's ⋮ menu and its hover buttons do, each confirmed by a toast as on YouTube.
export function useCardActions(video: VideoCard) {
  const { act } = useLibrary();
  return {
    queue: () => (localQueue.update((q) => enqueue(q, video)), notify('toast.queued')),
    watchLater: () => (act.add('watch-later', video), notify('toast.watchLater')),
    hide: () => {
      hiddenVideos.update((h) => [...h.filter((x) => x !== video.id), video.id]);
      notify('toast.hidden', () => unhide(video.id));
    },
  };
}

// "No me interesa" removes a video from every listing in this browser.
export function useHidden(id: string): boolean {
  return useLocal(hiddenVideos).includes(id);
}
