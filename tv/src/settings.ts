// The app's own settings (#79), kept on the device (AsyncStorage; localStorage on webOS). Read them with
// get(); screens re-render on change through useSettings().
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

export type Settings = {
  /** Play the next related video when one ends. */
  autoplay: boolean;
  /** Resting on a card plays it inside it, with sound (#80). */
  previews: boolean;
  /** Highest quality, in lines (0: automatic). */
  quality: 0 | 1080 | 720 | 480;
};

const KEY = 'younube.settings';
let current: Settings = { autoplay: true, previews: true, quality: 0 };
const listeners = new Set<(s: Settings) => void>();

AsyncStorage.getItem(KEY)
  .then(v => {
    if (v) set(JSON.parse(v), false);
  })
  .catch(() => {});

export function get(): Settings {
  return current;
}

export function set(change: Partial<Settings>, save = true) {
  current = { ...current, ...change };
  listeners.forEach(l => l(current));
  if (save) AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {});
}

export function useSettings(): Settings {
  const [s, setS] = useState(current);
  useEffect(() => {
    listeners.add(setS);
    setS(current);
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s;
}

/** The highest bitrate for a quality cap (YouTube's HLS H.264 variants), for the native players. */
export function maxBitRate(quality: Settings['quality']): number | undefined {
  return quality === 1080 ? 6_000_000 : quality === 720 ? 3_000_000 : quality === 480 ? 1_300_000 : undefined;
}
