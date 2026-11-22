import Hls from 'hls.js';
import { useEffect, useState, type RefObject } from 'react';
import type { Streams } from '../../../server/src/types';

export interface Quality {
  index: number;
  height: number;
}

export interface HlsControl {
  qualities: Quality[];
  level: number;
  setLevel: (index: number) => void;
  fatal: boolean;
}

function attach(
  video: HTMLVideoElement,
  streams: Streams,
  onLevels: (q: Quality[]) => void,
  onFatal: () => void,
) {
  if (!streams.hls || !Hls.isSupported()) {
    video.src = streams.hls ?? streams.progressive ?? '';
    return undefined;
  }
  const hls = new Hls({ capLevelToPlayerSize: false, startLevel: -1 });
  hls.on(Hls.Events.MANIFEST_PARSED, () =>
    onLevels(hls.levels.map((l, index) => ({ index, height: l.height }))),
  );
  hls.on(Hls.Events.ERROR, (_e, data) => data.fatal && onFatal());
  hls.loadSource(streams.hls);
  hls.attachMedia(video);
  return hls;
}

// Plays our proxied HLS master; -1 is "Auto", as in YouTube's quality menu.
export function useHls(ref: RefObject<HTMLVideoElement>, streams: Streams | undefined): HlsControl {
  const [qualities, setQualities] = useState<Quality[]>([]);
  const [hls, setHls] = useState<Hls>();
  const [level, setLevelState] = useState(-1);
  const [fatal, setFatal] = useState(false);
  useEffect(() => {
    if (!ref.current || !streams) return;
    const instance = attach(ref.current, streams, setQualities, () => setFatal(true));
    setHls(instance);
    return () => instance?.destroy();
  }, [ref, streams]);
  const setLevel = (index: number) => (hls ? (hls.currentLevel = index) : 0, setLevelState(index));
  return { qualities, level, setLevel, fatal };
}
