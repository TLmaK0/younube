// The video on Android TV (ExoPlayer) and Apple TV (AVPlayer). See Video.web.tsx for webOS.
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import VideoView, { VideoRef } from 'react-native-video';

export type VideoProps = {
  url: string;
  paused: boolean;
  style: StyleProp<ViewStyle>;
  onProgress: (time: number, seekable: number) => void;
  onLoad: (duration: number) => void;
  onError: (message: string) => void;
};
export type VideoHandle = { seek: (seconds: number) => void };

export const Video = forwardRef<VideoHandle, VideoProps>(function Video(p, ref) {
  const v = useRef<VideoRef>(null);
  useImperativeHandle(ref, () => ({ seek: s => v.current?.seek(s) }), []);
  return (
    <VideoView
      ref={v}
      source={{ uri: p.url, type: 'm3u8' } as any}
      style={p.style}
      paused={p.paused}
      resizeMode="contain"
      onProgress={e => p.onProgress(e.currentTime, e.seekableDuration)}
      onLoad={d => p.onLoad(d.duration)}
      onError={e => p.onError(JSON.stringify(e.error).slice(0, 300))}
    />
  );
});
