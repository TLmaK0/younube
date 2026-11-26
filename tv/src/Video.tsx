// The video on Android TV (ExoPlayer) and Apple TV (AVPlayer). See Video.web.tsx for webOS.
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import VideoView, { VideoRef } from 'react-native-video';
import { maxBitRate } from './settings';
import type { Stream } from './youtube';

export type VideoProps = {
  stream: Stream;
  paused: boolean;
  style: StyleProp<ViewStyle>;
  onProgress: (time: number, seekable: number, buffered: number) => void;
  onLoad: (duration: number) => void;
  onError: (message: string) => void;
  onEnd?: () => void;
  /** The highest quality, in lines (0: automatic; #79). */
  quality?: number;
  /** A card's preview (#80): with sound, looping, drawn inside the card. */
  preview?: boolean;
};
export type VideoHandle = { seek: (seconds: number) => void };

export const Video = forwardRef<VideoHandle, VideoProps>(function Video(p, ref) {
  const v = useRef<VideoRef>(null);
  useImperativeHandle(ref, () => ({ seek: s => v.current?.seek(s) }), []);
  return (
    <VideoView
      ref={v}
      source={{ uri: p.stream.url, type: 'm3u8' } as any}
      style={p.style}
      paused={p.paused}
      resizeMode="contain"
      onProgress={e => p.onProgress(e.currentTime, e.seekableDuration, e.playableDuration)}
      onLoad={d => p.onLoad(d.duration)}
      onError={e => p.onError(JSON.stringify(e.error).slice(0, 300))}
      onEnd={p.onEnd}
      maxBitRate={maxBitRate((p.preview ? 480 : p.quality ?? 0) as any)}
      repeat={!!p.preview}
      // A TextureView draws inside the card (a SurfaceView would be behind the page).
      viewType={p.preview ? 0 : undefined}
      disableFocus={!!p.preview}
      // Its view is focusable by default: a preview's took the focus inside the card, so a DOWN
      // clicked and didn't move. The app's keys go to its own buttons, never to the video.
      focusable={false}
      hideShutterView
      shutterColor="transparent"
    />
  );
});
