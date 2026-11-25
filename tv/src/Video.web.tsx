/// <reference lib="dom" />
// The video on webOS: a <video>. webOS TVs play HLS themselves; a browser without HLS (Chromium, the
// webOS simulator) gets hls.js. Same props as Video.tsx.
import Hls from 'hls.js';
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { StyleSheet } from 'react-native';
import type { VideoHandle, VideoProps } from './Video';

export type { VideoHandle, VideoProps } from './Video';

export const Video = forwardRef<VideoHandle, VideoProps>(function Video(p, ref) {
  const el = useRef<HTMLVideoElement | null>(null);
  const props = useRef(p);
  props.current = p;
  useImperativeHandle(ref, () => ({ seek: s => { if (el.current) el.current.currentTime = s; } }), []);

  useEffect(() => {
    const v = el.current!;
    const { url } = p.stream;
    const fail = (m: string) => props.current.onError(m);
    let hls: Hls | null = null;
    // A quality cap (#79) or a preview's 480p needs hls.js: the TV's own HLS player can't be capped.
    const capped = !!(props.current.preview || props.current.quality);
    if (v.canPlayType('application/vnd.apple.mpegurl') && !(capped && Hls.isSupported())) {
      v.src = url;
    } else if (Hls.isSupported()) {
      hls = new Hls();
      // The quality cap (#79): the highest variant within it.
      hls.on(Hls.Events.MANIFEST_PARSED, (_e, d) => {
        const cap = props.current.preview ? 480 : props.current.quality ?? 0;
        if (!cap || !hls) return;
        let top = -1;
        d.levels.forEach((l, i) => { if (l.height <= cap && (top < 0 || l.height > d.levels[top].height)) top = i; });
        if (top >= 0) hls.autoLevelCapping = top;
      });
      hls.on(Hls.Events.ERROR, (_e, d) => { if (d.fatal) fail(`${d.type}: ${d.details}`); });
      hls.loadSource(url);
      hls.attachMedia(v);
    } else fail('Este navegador no reproduce HLS');
    v.play().catch(() => {});
    return () => {
      hls?.destroy();
      v.removeAttribute('src');
      v.load();
    };
  }, [p.stream]);

  useEffect(() => {
    const v = el.current!;
    if (p.paused) v.pause();
    else v.play().catch(() => {});
  }, [p.paused]);

  const buffered = (v: HTMLVideoElement) => (v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0);
  const seekable = (v: HTMLVideoElement) => (v.seekable.length ? v.seekable.end(v.seekable.length - 1) : v.duration || 0);
  const flat = StyleSheet.flatten(p.style) as any;
  return (
    <video
      ref={el}
      style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'contain', background: '#000', ...(flat?.zIndex ? { zIndex: flat.zIndex } : {}) }}
      onTimeUpdate={e => props.current.onProgress(e.currentTarget.currentTime, seekable(e.currentTarget), buffered(e.currentTarget))}
      muted={!!p.preview}
      loop={!!p.preview}
      onEnded={() => props.current.onEnd?.()}
      onLoadedMetadata={e => props.current.onLoad(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
      onError={() => props.current.onError('No se puede reproducir (' + (el.current?.error?.code ?? '?') + ')')}
    />
  );
});
