import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { VideoDetails } from '../../../server/src/types';
import { usePlayerSession } from '../app/playerSession';
import { useAsync } from '../app/useAsync';
import { useQueue } from '../app/useQueue';
import { Failure } from '../components/Failure';
import { SubscribeButton } from '../components/library/SubscribeButton';
import { LikeButton, SaveButton, useRecordHistory } from '../components/library/WatchActions';
import { Comments } from '../components/watch/Comments';
import { Description } from '../components/watch/Description';
import { Secondary, useNext } from '../components/watch/Secondary';
import { VideoMeta } from '../components/watch/VideoMeta';
import { videoOf } from '../lib/endpoints';
import type { Target } from '../lib/playerTargets';

function seek(seconds: number) {
  const video = document.querySelector<HTMLVideoElement>('.player video');
  if (video) video.currentTime = seconds;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// The watch page lends the app's one player a slot (issue #27: it survives leaving the page).
function PlayerSlot({ id, list, next }: { id: string; list?: string; next?: Target }) {
  const { start, setNext, dock } = usePlayerSession();
  useEffect(() => start({ id, list }), [start, id, list]);
  useEffect(() => setNext(next), [setNext, next]);
  return <div className="player-slot" ref={dock} />;
}

function Details({ id }: { id: string }) {
  const video = useAsync(() => videoOf(id), id);
  if (video.state === 'failed') return <Failure reason={video.reason} retry={video.retry} />;
  if (video.state === 'loading') return <div className="spinner" />;
  return <DetailsView video={video.data} id={id} />;
}

function DetailsView({ video, id }: { video: VideoDetails; id: string }) {
  useRecordHistory(video);
  return (
    <>
      <VideoMeta
        video={video}
        subscribe={<SubscribeButton channel={video.channel} />}
        like={<LikeButton video={video} />}
        extra={<SaveButton video={video} />}
      />
      <Description video={video} onSeek={seek} />
      <Comments id={id} onSeek={seek} />
    </>
  );
}

export function Watch() {
  const [params] = useSearchParams();
  const id = params.get('v') ?? '';
  const queue = useQueue(params.get('list'));
  const { theater } = usePlayerSession();
  const next = useNext(id, queue);
  return (
    <div className={`watch${theater ? ' theater' : ''}`}>
      <div className="watch-primary">
        <PlayerSlot id={id} list={params.get('list') ?? undefined} next={next} />
        <Details id={id} />
      </div>
      <Secondary id={id} queue={queue} />
    </div>
  );
}
