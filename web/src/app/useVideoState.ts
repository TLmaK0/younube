import { useEffect, useState, type RefObject } from 'react';

export interface VideoState {
  playing: boolean;
  time: number;
  duration: number;
  buffered: number;
  volume: number;
  muted: boolean;
  rate: number;
  ended: boolean;
}

const initial: VideoState = {
  playing: false,
  time: 0,
  duration: 0,
  buffered: 0,
  volume: 1,
  muted: false,
  rate: 1,
  ended: false,
};
const events = [
  'play',
  'pause',
  'timeupdate',
  'durationchange',
  'progress',
  'volumechange',
  'ratechange',
  'ended',
  'loadedmetadata',
];

function read(v: HTMLVideoElement): VideoState {
  const end = v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0;
  return {
    playing: !v.paused,
    time: v.currentTime,
    duration: v.duration || 0,
    buffered: end,
    volume: v.volume,
    muted: v.muted,
    rate: v.playbackRate,
    ended: v.ended,
  };
}

// Mirrors the <video> element's state into React on each media event.
export function useVideoState(ref: RefObject<HTMLVideoElement>): VideoState {
  const [state, setState] = useState(initial);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const update = () => setState(read(video));
    events.forEach((e) => video.addEventListener(e, update));
    return () => events.forEach((e) => video.removeEventListener(e, update));
  }, [ref]);
  return state;
}
