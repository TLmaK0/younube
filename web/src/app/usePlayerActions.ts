import { useEffect, useMemo, type RefObject } from 'react';
import type { Target } from '../lib/playerTargets';
import { clamp } from '../lib/time';
import type { PlayerSession } from './playerSession';
import type { PlayerNav } from './usePlayerNav';
import { playerHandlers, usePlayerKeys } from './usePlayerKeys';

export interface ControlActions {
  toggle: () => void;
  seek: (t: number) => void;
  mute: () => void;
  setVolume: (v: number) => void;
  setRate: (r: number) => void;
  fullscreen: () => void;
  theater: () => void;
  miniplayer: () => void;
  pip: () => void;
  next?: () => void;
}

type Video = () => HTMLVideoElement;

const pip = (v: Video) => () =>
  void (document.pictureInPictureElement ? document.exitPictureInPicture() : v().requestPictureInPicture());

const nextOf = (nav: PlayerNav, next?: Target) => next && (() => nav.go(next));

function buildActions(
  v: Video,
  fullscreen: () => void,
  session: PlayerSession,
  nav: PlayerNav,
): ControlActions {
  return {
    toggle: () => void (v().paused ? v().play() : v().pause()),
    seek: (t) => (v().currentTime = clamp(t, 0, v().duration || 0)),
    mute: () => (v().muted = !v().muted),
    setVolume: (x) => ((v().volume = x), (v().muted = x === 0)),
    setRate: (r) => (v().playbackRate = r),
    fullscreen,
    theater: session.toggleTheater,
    miniplayer: nav.miniplayer,
    pip: pip(v),
    next: nextOf(nav, session.next),
  };
}

export function usePlayerActions(
  video: RefObject<HTMLVideoElement>,
  fullscreen: () => void,
  session: PlayerSession,
  nav: PlayerNav,
): ControlActions {
  return useMemo(
    () => buildActions(() => video.current as HTMLVideoElement, fullscreen, session, nav),
    [video, fullscreen, session, nav],
  );
}

// Every shortcut on the watch page; in the miniplayer only `i` (expand), as the page under it
// may want its keys.
export function usePlayerShortcuts(
  video: RefObject<HTMLVideoElement>,
  act: ControlActions,
  captions: () => void,
  mini: boolean,
): void {
  const handlers = useMemo(() => {
    const extra = { fullscreen: act.fullscreen, theater: act.theater, captions, miniplayer: act.miniplayer };
    return mini ? { miniplayer: act.miniplayer } : playerHandlers(extra);
  }, [act, captions, mini]);
  usePlayerKeys(video, handlers);
}

// When a video ends with autoplay on, the next one plays; otherwise the end screen shows.
export function useAutoNext(ended: boolean, session: PlayerSession, nav: PlayerNav): boolean {
  const { autoplay, next } = session;
  useEffect(() => void (ended && autoplay && next && nav.go(next)), [ended, autoplay, next, nav]);
  return ended && !(autoplay && next);
}
