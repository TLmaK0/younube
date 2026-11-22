import { useEffect, useState } from 'react';
import type { VideoCard } from '../../../server/src/types';
import { playlistOf } from '../lib/endpoints';
import { isLocal, localList, type LocalList } from '../lib/localLists';
import { useT } from './context';
import { useLibrary } from './library';

export interface Queue {
  id: string;
  title: string;
  videos: VideoCard[];
}

function useRemoteQueue(id: string | null): Queue | undefined {
  const [queue, setQueue] = useState<Queue>();
  useEffect(() => {
    setQueue(undefined);
    if (!id || isLocal(id)) return;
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

// The queue a watch page plays from: one of our lists, or a YouTube playlist.
export function useQueue(id: string | null): Queue | undefined {
  const local = useLocalQueue(id);
  const remote = useRemoteQueue(id);
  return local ?? remote;
}
