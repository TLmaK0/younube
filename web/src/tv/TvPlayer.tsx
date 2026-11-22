import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Streams, VideoDetails } from '../../../server/src/types';
import { useT } from '../app/context';
import type { Async } from '../app/useAsync';
import { useHls } from '../app/useHls';
import { useVideoState, type VideoState } from '../app/useVideoState';
import { Failure } from '../components/Failure';
import { Icon } from '../components/Icon';
import type { FailureReason } from '../lib/api';
import { formatTime } from '../lib/time';
import { nextVideo, tvCards } from '../lib/tvPlayer';
import { focusables, focusOn } from './focus';
import { TvRow } from './TvRow';
import { controlsShown, start, useTvPlayer } from './useTvPlayer';

function Title({ video }: { video?: VideoDetails }) {
  return (
    <div className="tv-controls-title">
      <h1>{video?.title}</h1>
      <p>{video?.channel.name}</p>
    </div>
  );
}

function Controls({ state, video, shown }: { state: VideoState; video?: VideoDetails; shown: boolean }) {
  const progress = state.duration ? (100 * state.time) / state.duration : 0;
  return (
    <div className={`tv-controls${shown ? ' shown' : ''}`} data-testid="tv-controls">
      <Title video={video} />
      <div className="tv-controls-bar">
        <Icon name={state.playing ? 'pause' : 'play'} />
        <div className="tv-progress">
          <div style={{ width: `${progress}%` }} />
        </div>
        <span>{`${formatTime(state.time)} / ${formatTime(state.duration)}`}</span>
      </div>
    </div>
  );
}

function UpNextContent({ details }: { details: Async<VideoDetails> }) {
  const t = useT();
  if (details.state === 'failed') return <Failure reason={details.reason} retry={details.retry} />;
  if (details.state === 'loading') return <div className="spinner" />;
  const { id, related } = details.data;
  return <TvRow id={`upnext-${id}`} title={t('tv.upNext')} items={tvCards(related)} />;
}

// "Up next": the related videos in a row over the bottom of the picture (or why they are missing);
// focus goes to its first card.
function UpNext({ details }: { details: Async<VideoDetails> }) {
  const box = useRef<HTMLDivElement>(null);
  const ready = details.state === 'ready';
  useEffect(() => {
    const first = box.current && focusables(box.current)[0];
    if (first) focusOn(first);
  }, [ready]);
  return (
    <div className="tv-upnext" ref={box} data-testid="tv-upnext">
      <UpNextContent details={details} />
    </div>
  );
}

// When a video ends the next related one plays in its place (Back still returns to where it was opened).
const play = (e: SyntheticEvent<HTMLVideoElement>) => start(e.currentTarget);

function useAutoplay(ended: boolean, video?: VideoDetails) {
  const navigate = useNavigate();
  const next = video && nextVideo(video.related);
  useEffect(() => {
    if (ended && next) navigate(`/tv/watch?v=${next}`, { replace: true });
  }, [ended, next, navigate]);
}

/** A player that cannot play names why, centred where the picture would be. */
export function PlayerFailure(props: { reason: FailureReason; retry?: () => void }) {
  return (
    <div className="tv-player-failure">
      <Failure {...props} />
    </div>
  );
}

function usePlayer(streams: Streams, video?: VideoDetails) {
  const ref = useRef<HTMLVideoElement>(null);
  const hls = useHls(ref, streams);
  const state = useVideoState(ref);
  const panel = useTvPlayer(ref, state.playing);
  const [broken, setBroken] = useState(false);
  useAutoplay(state.ended, video);
  return { ref, state, panel, failed: hls.fatal || broken, onError: () => setBroken(true) };
}

/** The full-screen TV player: our proxied HLS, driven by the remote. */
export function TvPlayer({ streams, details }: { streams: Streams; details: Async<VideoDetails> }) {
  const video = details.state === 'ready' ? details.data : undefined;
  const { ref, state, panel, failed, onError } = usePlayer(streams, video);
  if (failed) return <PlayerFailure reason="unavailable" />;
  return (
    <>
      <video ref={ref} className="tv-video" playsInline onLoadedMetadata={play} onError={onError} />
      <Controls state={state} video={video} shown={controlsShown(panel, state.playing)} />
      {panel === 'related' && <UpNext details={details} />}
    </>
  );
}
