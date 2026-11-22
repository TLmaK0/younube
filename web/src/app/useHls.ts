import Hls, { type ErrorData } from 'hls.js';
import { useEffect, useState, type RefObject } from 'react';
import type { Streams } from '../../../server/src/types';
import { afterStep, nextStep, type ErrorKind, type Step, type Tried } from '../lib/recovery';

export interface Quality {
  index: number;
  height: number;
}

export interface HlsControl {
  qualities: Quality[];
  level: number;
  setLevel: (index: number) => void;
  /** playback could not be recovered (reason `playback`) */
  fatal: boolean;
}

interface Hooks {
  onLevels: (q: Quality[]) => void;
  onFatal: () => void;
  onReady: (hls: Hls) => void;
}

const kinds: Record<string, ErrorKind> = {
  [Hls.ErrorTypes.NETWORK_ERROR]: 'network',
  [Hls.ErrorTypes.MEDIA_ERROR]: 'media',
};

// A plain file (the progressive fallback, or no hls.js): its own error is the end of the road.
function playFile(video: HTMLVideoElement, src: string, onFatal: () => void) {
  video.addEventListener('error', onFatal, { once: true });
  video.src = src;
}

interface Ctx {
  hls: Hls;
  video: HTMLVideoElement;
  streams: Streams;
  hooks: Hooks;
  timers: number[];
}

// Before the master is parsed there is nothing to resume: the master itself is asked for again.
const reload = (c: Ctx) =>
  c.hls.levels.length ? c.hls.startLoad() : c.hls.loadSource(String(c.streams.hls));

const steps: { [A in Step['action']]: (ctx: Ctx, step: Extract<Step, { action: A }>) => void } = {
  reload: (c, step) => void c.timers.push(window.setTimeout(() => reload(c), step.delay)),
  recoverMedia: (c) => c.hls.recoverMediaError(),
  swapAudioCodec: (c) => (c.hls.swapAudioCodec(), c.hls.recoverMediaError()),
  progressive: (c) => (
    c.hls.detachMedia(), playFile(c.video, String(c.streams.progressive), c.hooks.onFatal)
  ),
  fail: (c) => c.hooks.onFatal(),
};

const take = (ctx: Ctx, step: Step) => (steps[step.action] as (c: Ctx, s: Step) => void)(ctx, step);

function recover(ctx: Ctx) {
  let tried: Tried = { network: 0, media: 0 };
  ctx.hls.on(Hls.Events.FRAG_LOADED, () => (tried = { ...tried, network: 0 }));
  ctx.hls.on(Hls.Events.ERROR, (_e, data: ErrorData) => {
    if (!data.fatal) return;
    const step = nextStep(kinds[data.type] ?? 'other', tried, !!ctx.streams.progressive);
    tried = afterStep(step, tried);
    take(ctx, step);
  });
}

function attach(video: HTMLVideoElement, streams: Streams, hooks: Hooks): () => void {
  if (!streams.hls || !Hls.isSupported()) {
    playFile(video, streams.hls ?? streams.progressive ?? '', hooks.onFatal);
    return () => undefined;
  }
  const hls = new Hls({ capLevelToPlayerSize: false, startLevel: -1 });
  const ctx: Ctx = { hls, video, streams, hooks, timers: [] };
  hls.on(Hls.Events.MANIFEST_PARSED, () =>
    hooks.onLevels(hls.levels.map((l, index) => ({ index, height: l.height }))),
  );
  recover(ctx);
  hls.loadSource(streams.hls);
  hls.attachMedia(video);
  hooks.onReady(hls);
  return () => (ctx.timers.forEach((id) => window.clearTimeout(id)), hls.destroy());
}

// Plays our proxied HLS master; -1 is "Auto", as in YouTube's quality menu.
export function useHls(ref: RefObject<HTMLVideoElement>, streams: Streams | undefined): HlsControl {
  const [qualities, setQualities] = useState<Quality[]>([]);
  const [hls, setHls] = useState<Hls>();
  const [level, setLevelState] = useState(-1);
  const [fatal, setFatal] = useState(false);
  useEffect(() => {
    if (!ref.current || !streams) return;
    const hooks = { onLevels: setQualities, onFatal: () => setFatal(true), onReady: setHls };
    return attach(ref.current, streams, hooks);
  }, [ref, streams]);
  const setLevel = (index: number) => (hls ? (hls.currentLevel = index) : 0, setLevelState(index));
  return { qualities, level, setLevel, fatal };
}
