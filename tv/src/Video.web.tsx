/// <reference lib="dom" />
// The video on webOS: a <video>. webOS TVs play HLS themselves; a browser without HLS (Chromium, the
// webOS simulator) gets hls.js. Same props as Video.tsx.
import Hls from 'hls.js';
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { StyleSheet } from 'react-native';
import type { VideoHandle, VideoProps } from './Video';
import { audioTrack } from './audio';

export type { VideoHandle, VideoProps } from './Video';

export const Video = forwardRef<VideoHandle, VideoProps>(function Video(p, ref) {
  const el = useRef<HTMLVideoElement | null>(null);
  const props = useRef(p);
  props.current = p;
  const hlsRef = useRef<Hls | null>(null);
  useImperativeHandle(ref, () => ({ seek: s => { if (el.current) el.current.currentTime = s; } }), []);

  useEffect(() => {
    const v = el.current!;
    const { url } = p.stream;
    const fail = (m: string) => props.current.onError(m);
    let hls: Hls | null = null;
    // A quality cap (#79), a preview's 480p, or choosing the audio language or captions (#93) needs
    // hls.js: the TV's own HLS player can't be capped, and picks the tracks itself.
    const capped = !!(props.current.preview || props.current.quality || p.stream.audio.length || p.stream.captions.length);
    if (v.canPlayType('application/vnd.apple.mpegurl') && !(capped && Hls.isSupported())) {
      v.src = url;
    } else if (Hls.isSupported()) {
      hls = new Hls();
      // The quality cap (#79): the highest variant within it.
      hls.on(Hls.Events.MANIFEST_PARSED, () => hls && capQuality(hls, props.current));
      // The audio language (#93): YouTube marks none DEFAULT, and hls.js would play the first listed.
      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => hls && pickAudio(hls, props.current));
      hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, () => hls && pickCaptions(hls, props.current));
      hls.on(Hls.Events.ERROR, (_e, d) => { if (d.fatal) fail(`${d.type}: ${d.details}`); });
      hls.loadSource(url);
      hls.attachMedia(v);
      hlsRef.current = hls;
    } else fail('Este navegador no reproduce HLS');
    v.play().catch(() => {});
    return () => {
      hlsRef.current = null;
      hls?.destroy();
      v.removeAttribute('src');
      v.load();
    };
  }, [p.stream]);

  useEffect(() => {
    if (hlsRef.current) pickAudio(hlsRef.current, p);
  }, [p.audio]);

  useEffect(() => {
    if (hlsRef.current) pickCaptions(hlsRef.current, p);
  }, [p.captions]);

  useEffect(() => {
    if (hlsRef.current) capQuality(hlsRef.current, p);
  }, [p.quality]);

  useEffect(() => {
    el.current!.playbackRate = p.rate ?? 1;
  }, [p.rate, p.stream]);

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
      loop={!!p.preview || !!p.loop}
      onEnded={() => props.current.onEnd?.()}
      onLoadedMetadata={e => props.current.onLoad(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
      onError={() => props.current.onError('No se puede reproducir (' + (el.current?.error?.code ?? '?') + ')')}
    />
  );
});

/** Switches hls.js to the chosen audio rendition, or the original (#93). */
function pickAudio(hls: Hls, p: VideoProps) {
  const name = audioTrack(p.stream.audio, p.audio)?.name;
  const i = name ? hls.audioTracks.findIndex(t => t.name === name) : -1;
  if (i >= 0 && hls.audioTrack !== i) hls.audioTrack = i;
}

/** Shows the chosen captions with hls.js, or none (#93). */
function pickCaptions(hls: Hls, p: VideoProps) {
  const i = p.captions ? hls.subtitleTracks.findIndex(t => t.name === p.captions) : -1;
  hls.subtitleDisplay = i >= 0;
  if (hls.subtitleTrack !== i) hls.subtitleTrack = i;
}

/** The quality cap (#79, #93): the highest variant within it; none, automatic. */
function capQuality(hls: Hls, p: VideoProps) {
  const cap = p.preview ? 480 : p.quality ?? 0;
  let top = -1;
  if (cap) hls.levels.forEach((l, i) => { if (l.height <= cap && (top < 0 || l.height > hls.levels[top].height)) top = i; });
  hls.autoLevelCapping = top;
}
