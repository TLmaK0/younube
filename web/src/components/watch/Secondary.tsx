import type { ReactNode } from 'react';
import type { VideoDetails } from '../../../../server/src/types';
import { useAsync } from '../../app/useAsync';
import type { Queue } from '../../app/useQueue';
import { videoOf } from '../../lib/endpoints';
import { nextInQueue } from '../../lib/queue';
import { QueuePanel } from './QueuePanel';
import { RelatedPanel } from './RelatedPanel';

function relatedNext(video: VideoDetails | undefined): string | undefined {
  return video?.related.find((c) => c.kind === 'video' && !c.live)?.id;
}

// What plays when the current video ends: the queue's next, else the first related video.
export function useNext(id: string, queue: Queue | undefined): { id: string; list?: string } | undefined {
  const video = useAsync(() => videoOf(id), id);
  const queued = queue && nextInQueue(queue.videos, id);
  if (queued) return { id: queued, list: queue.id };
  const related = relatedNext(video.state === 'ready' ? video.data : undefined);
  return related ? { id: related } : undefined;
}

// An open engagement panel (the transcript) sits on top of the column, as on YouTube.
export function Secondary({ id, queue, panel }: { id: string; queue?: Queue; panel?: ReactNode }) {
  const video = useAsync(() => videoOf(id), id);
  return (
    <aside className="watch-secondary">
      {panel}
      {queue && <QueuePanel queue={queue} current={id} />}
      {video.state === 'ready' && <RelatedPanel key={id} video={video.data} />}
    </aside>
  );
}
