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
    let hls: Hls | null = null;
    if (v.canPlayType('application/vnd.apple.mpegurl')) v.src = p.url;
    else if (Hls.isSupported()) {
      hls = new Hls();
      hls.on(Hls.Events.ERROR, (_e, d) => { if (d.fatal) props.current.onError(`${d.type}: ${d.details}`); });
      hls.loadSource(p.url);
      hls.attachMedia(v);
    } else props.current.onError('Este navegador no reproduce HLS');
    v.play().catch(() => {});
    return () => {
      hls?.destroy();
      v.removeAttribute('src');
      v.load();
    };
  }, [p.url]);

  useEffect(() => {
    const v = el.current!;
    if (p.paused) v.pause();
    else v.play().catch(() => {});
  }, [p.paused]);

  const seekable = (v: HTMLVideoElement) => (v.seekable.length ? v.seekable.end(v.seekable.length - 1) : v.duration || 0);
  const flat = StyleSheet.flatten(p.style) as any;
  return (
    <video
      ref={el}
      style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'contain', background: '#000', ...(flat?.zIndex ? { zIndex: flat.zIndex } : {}) }}
      onTimeUpdate={e => props.current.onProgress(e.currentTarget.currentTime, seekable(e.currentTarget))}
      onLoadedMetadata={e => props.current.onLoad(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
      onError={() => props.current.onError('No se puede reproducir (' + (el.current?.error?.code ?? '?') + ')')}
    />
  );
});
