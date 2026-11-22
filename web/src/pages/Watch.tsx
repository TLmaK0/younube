import { useEffect, useState } from 'react';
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
import { TranscriptPanel } from '../components/watch/Transcript';
import { VideoMeta } from '../components/watch/VideoMeta';
import { videoOf } from '../lib/endpoints';
import type { Target } from '../lib/playerTargets';

function seekVideo(seconds: number) {
  const video = document.querySelector<HTMLVideoElement>('.player video');
  if (video) video.currentTime = seconds;
}

const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
const seek = (seconds: number) => (seekVideo(seconds), toTop());

// The watch page lends the app's one player a slot (issue #27: it survives leaving the page).
function PlayerSlot({ id, list, next }: { id: string; list?: string; next?: Target }) {
  const { start, setNext, dock } = usePlayerSession();
  useEffect(() => start({ id, list }), [start, id, list]);
  useEffect(() => setNext(next), [setNext, next]);
  return <div className="player-slot" ref={dock} />;
}

type Opens = { id: string; onTranscript: () => void };

function Details({ id, onTranscript }: Opens) {
  const video = useAsync(() => videoOf(id), id);
  if (video.state === 'failed') return <Failure reason={video.reason} retry={video.retry} />;
  if (video.state === 'loading') return <div className="spinner" />;
  return <DetailsView video={video.data} id={id} onTranscript={onTranscript} />;
}

function DetailsView({ video, id, onTranscript }: Opens & { video: VideoDetails }) {
  useRecordHistory(video);
  return (
    <>
      <VideoMeta
        video={video}
        subscribe={<SubscribeButton channel={video.channel} />}
        like={<LikeButton video={video} />}
        extra={<SaveButton video={video} />}
      />
      <Description video={video} onSeek={seek} onTranscript={onTranscript} />
      <Comments id={id} onSeek={seek} />
    </>
  );
}

// The transcript panel belongs to the video it was opened on; another video closes it.
function useTranscriptFor(id: string) {
  const [shownFor, setShownFor] = useState<string>();
  const open = () => (setShownFor(id), toTop());
  const panel = shownFor === id && (
    <TranscriptPanel id={id} onSeek={seekVideo} onClose={() => setShownFor(undefined)} />
  );
  return { open, panel };
}

export function Watch() {
  const [params] = useSearchParams();
  const id = params.get('v') ?? '';
  const queue = useQueue(params.get('list'));
  const { theater } = usePlayerSession();
  const next = useNext(id, queue);
  const transcript = useTranscriptFor(id);
  return (
    <div className={`watch${theater ? ' theater' : ''}`}>
      <div className="watch-primary">
        <PlayerSlot id={id} list={params.get('list') ?? undefined} next={next} />
        <Details id={id} onTranscript={transcript.open} />
      </div>
      <Secondary id={id} queue={queue} panel={transcript.panel} />
    </div>
  );
}
