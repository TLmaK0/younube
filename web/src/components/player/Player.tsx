import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { Streams } from '../../../../server/src/types';
import { useHls } from '../../app/useHls';
import { playerHandlers, usePlayerKeys } from '../../app/usePlayerKeys';
import { useVideoState } from '../../app/useVideoState';
import { clamp } from '../../lib/time';
import { Failure } from '../Failure';
import { Controls, type ControlActions } from './Controls';

export interface PlayerProps {
  streams: Streams;
  onTheater: () => void;
  onEnded?: () => void;
  onNext?: () => void;
}

function useFullscreen(box: RefObject<HTMLDivElement>) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, [box]);
  const toggle = useMemo(
    () => () =>
      void (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen()),
    [box],
  );
  return { full, toggle };
}

type Hooks = Pick<PlayerProps, 'onTheater' | 'onNext'>;

function buildActions(v: () => HTMLVideoElement, fullscreen: () => void, hooks: Hooks): ControlActions {
  const handlers = playerHandlers(fullscreen, hooks.onTheater);
  return {
    toggle: () => handlers.toggle(v()),
    seek: (t) => (v().currentTime = clamp(t, 0, v().duration || 0)),
    mute: () => handlers.mute(v()),
    setVolume: (x) => ((v().volume = x), (v().muted = x === 0)),
    setRate: (r) => (v().playbackRate = r),
    fullscreen,
    theater: hooks.onTheater,
    next: hooks.onNext,
  };
}

function usePlayer(props: PlayerProps) {
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const hls = useHls(video, props.streams);
  const state = useVideoState(video);
  const { full, toggle } = useFullscreen(box);
  const { onTheater, onNext, onEnded } = props;
  const act = useMemo(
    () => buildActions(() => video.current as HTMLVideoElement, toggle, { onTheater, onNext }),
    [toggle, onTheater, onNext],
  );
  usePlayerKeys(
    video,
    useMemo(() => playerHandlers(toggle, onTheater), [toggle, onTheater]),
  );
  useEffect(() => void (state.ended && onEnded?.()), [state.ended, onEnded]);
  return { video, box, hls, state, full, act };
}

export function Player(props: PlayerProps) {
  const { video, box, hls, state, full, act } = usePlayer(props);
  if (hls.fatal) return <Failure reason="unavailable" />;
  return (
    <div className={`player ${state.playing ? 'playing' : 'paused'}`} ref={box} data-testid="player">
      <video ref={video} autoPlay playsInline onClick={act.toggle} />
      <Controls state={state} act={act} hls={hls} full={full} />
    </div>
  );
}
