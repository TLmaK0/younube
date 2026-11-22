import { useEffect, useState } from 'react';
import type { VideoCard } from '../../../server/src/types';
import { playlistOf } from '../lib/endpoints';
import { QUEUE, queueIdFor } from '../lib/localQueue';
import { isLocal, localList, type LocalList } from '../lib/localLists';
import { useT } from './context';
import { useLibrary } from './library';
import { localQueue, useLocal } from './local';

export interface Queue {
  id: string;
  title: string;
  videos: VideoCard[];
  /** only the browser's own queue can be cleared from its panel */
  clear?: () => void;
}

function useRemoteQueue(id: string | null): Queue | undefined {
  const [queue, setQueue] = useState<Queue>();
  useEffect(() => {
    setQueue(undefined);
    if (!id || isLocal(id) || id === QUEUE) return;
    playlistOf(id).then(
      (p) =>
        setQueue({ id, title: p.title, videos: p.items.filter((c): c is VideoCard => c.kind === 'video') }),
      () => setQueue(undefined),
    );
  }, [id]);
  return queue;
}

function titleOf(list: LocalList, t: ReturnType<typeof useT>): string {
  return list.titleKey ? t(list.titleKey) : (list.title ?? '');
}

function useLocalQueue(id: string | null): Queue | undefined {
  const t = useT();
  const { library } = useLibrary();
  const local = id && isLocal(id) ? localList(library, id) : undefined;
  return local && { id: local.id, title: titleOf(local, t), videos: local.videos };
}

// "Añadir a la cola": the browser's queue, shown on every watch page while it has videos.
function useBrowserQueue(id: string | null, videos: VideoCard[]): Queue | undefined {
  const t = useT();
  if (id !== QUEUE || !videos.length) return undefined;
  return { id, title: t('queue.title'), videos, clear: () => localQueue.set([]) };
}

// The queue a watch page plays from: an explicit list (ours or YouTube's), else the local queue.
export function useQueue(list: string | null): Queue | undefined {
  const queued = useLocal(localQueue);
  const id = queueIdFor(list, queued.length);
  const browser = useBrowserQueue(id, queued);
  const local = useLocalQueue(id);
  const remote = useRemoteQueue(id);
  return browser ?? local ?? remote;
}
