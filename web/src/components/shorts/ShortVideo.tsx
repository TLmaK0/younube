import { useRef, type RefObject } from 'react';
import type { Streams } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useHls } from '../../app/useHls';
import { useVideoState } from '../../app/useVideoState';
import { Icon } from '../Icon';

function MuteButton({ video, muted }: { video: RefObject<HTMLVideoElement>; muted: boolean }) {
  const t = useT();
  const flip = () => void (video.current && (video.current.muted = !video.current.muted));
  return (
    <button className="short-mute" aria-label={t('player.mute')} onClick={flip}>
      <Icon name={muted ? 'muted' : 'volume'} />
    </button>
  );
}

// A 9:16 looping player: tap to pause, a mute toggle, a thin progress line — Shorts' controls.
export function ShortVideo({ streams }: { streams: Streams }) {
  const ref = useRef<HTMLVideoElement>(null);
  useHls(ref, streams);
  const state = useVideoState(ref);
  const toggle = () => void (ref.current?.paused ? ref.current.play() : ref.current?.pause());
  const pct = state.duration ? (state.time / state.duration) * 100 : 0;
  return (
    <div className="short-video" data-testid="short-player">
      <video ref={ref} autoPlay loop playsInline onClick={toggle} />
      <MuteButton video={ref} muted={state.muted} />
      <div className="short-progress" style={{ width: `${pct}%` }} />
    </div>
  );
}
