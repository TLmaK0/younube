import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Streams, VideoDetails } from '../../../server/src/types';
import { useT } from '../app/context';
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

// "Up next": the related videos in a row over the bottom of the picture; focus goes to its first card.
function UpNext({ video }: { video: VideoDetails }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const first = box.current && focusables(box.current)[0];
    if (first) focusOn(first);
  }, []);
  return (
    <div className="tv-upnext" ref={box} data-testid="tv-upnext">
      <TvRow id={`upnext-${video.id}`} title={t('tv.upNext')} items={tvCards(video.related)} />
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
export function TvPlayer({ streams, video }: { streams: Streams; video?: VideoDetails }) {
  const { ref, state, panel, failed, onError } = usePlayer(streams, video);
  if (failed) return <PlayerFailure reason="unavailable" />;
  return (
    <>
      <video ref={ref} className="tv-video" playsInline onLoadedMetadata={play} onError={onError} />
      <Controls state={state} video={video} shown={controlsShown(panel, state.playing)} />
      {panel === 'related' && video && <UpNext video={video} />}
    </>
  );
}
