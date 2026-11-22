import { useEffect, type RefObject } from 'react';
import { readFlag, readNumber, write } from '../lib/prefs';

const store = typeof localStorage === 'undefined' ? undefined : localStorage;

// The volume and mute state are remembered between videos and visits, like YouTube's.
export function useVolumeMemory(ref: RefObject<HTMLVideoElement>): void {
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.volume = readNumber(store, 'volume', 1);
    video.muted = readFlag(store, 'muted', false);
    const save = () => (
      write(store, 'volume', String(video.volume)), write(store, 'muted', video.muted ? '1' : '0')
    );
    video.addEventListener('volumechange', save);
    return () => video.removeEventListener('volumechange', save);
  }, [ref]);
}
