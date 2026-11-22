import { useCallback, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { VideoDetails } from '../../../server/src/types';
import { useAsync } from '../app/useAsync';
import { useQueue } from '../app/useQueue';
import { Failure } from '../components/Failure';
import { SubscribeButton } from '../components/library/SubscribeButton';
import { LikeButton, SaveButton, useRecordHistory } from '../components/library/WatchActions';
import { Player } from '../components/player/Player';
import { Comments } from '../components/watch/Comments';
import { Description } from '../components/watch/Description';
import { Secondary, useNext } from '../components/watch/Secondary';
import { VideoMeta } from '../components/watch/VideoMeta';
import type { FailureReason } from '../lib/api';
import { streamsOf, videoOf } from '../lib/endpoints';

function seek(seconds: number) {
  const video = document.querySelector<HTMLVideoElement>('.player video');
  if (video) video.currentTime = seconds;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function PlayerFailure(props: { reason: FailureReason; retry: () => void }) {
  return (
    <div className="player player-failure">
      <Failure {...props} />
    </div>
  );
}

function PlayerSlot(props: { id: string; onTheater: () => void; next?: { id: string; list?: string } }) {
  const navigate = useNavigate();
  const streams = useAsync(() => streamsOf(props.id), props.id);
  const { next } = props;
  const goNext = useCallback(
    () => next && navigate(`/watch?v=${next.id}${next.list ? `&list=${next.list}` : ''}`),
    [next, navigate],
  );
  if (streams.state === 'failed') return <PlayerFailure reason={streams.reason} retry={streams.retry} />;
  if (streams.state === 'loading') return <div className="player player-loading" />;
  return (
    <Player
      streams={streams.data}
      onTheater={props.onTheater}
      onEnded={goNext}
      onNext={props.next ? goNext : undefined}
    />
  );
}

function Details({ id }: { id: string }) {
  const video = useAsync(() => videoOf(id), id);
  if (video.state === 'failed') return <Failure reason={video.reason} retry={video.retry} />;
  if (video.state === 'loading') return <div className="spinner" />;
  return <DetailsView video={video.data} id={id} />;
}

function DetailsView({ video, id }: { video: VideoDetails; id: string }) {
  useRecordHistory(video);
  const extra = (
    <>
      <LikeButton video={video} />
      <SaveButton video={video} />
    </>
  );
  return (
    <>
      <VideoMeta video={video} subscribe={<SubscribeButton channel={video.channel} />} extra={extra} />
      <Description video={video} onSeek={seek} />
      <Comments id={id} onSeek={seek} />
    </>
  );
}

export function Watch() {
  const [params] = useSearchParams();
  const id = params.get('v') ?? '';
  const queue = useQueue(params.get('list'));
  const [theater, setTheater] = useState(false);
  const toggleTheater = useCallback(() => setTheater((t) => !t), []);
  const next = useNext(id, queue);
  return (
    <div className={`watch${theater ? ' theater' : ''}`}>
      <div className="watch-primary">
        <PlayerSlot key={id} id={id} onTheater={toggleTheater} next={next} />
        <Details id={id} />
      </div>
      <Secondary id={id} queue={queue} />
    </div>
  );
}
