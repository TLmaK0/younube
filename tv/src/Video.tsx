// The video on Android TV (ExoPlayer) and Apple TV (AVPlayer). See Video.web.tsx for webOS.
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { Platform, StyleProp, ViewStyle } from 'react-native';
import VideoView, { SelectedTrackType, VideoRef } from 'react-native-video';
import { audioTrack } from './audio';
import type { Stream } from './youtube';

export type VideoProps = {
  stream: Stream;
  paused: boolean;
  style: StyleProp<ViewStyle>;
  onProgress: (time: number, seekable: number, buffered: number) => void;
  onLoad: (duration: number) => void;
  onError: (message: string) => void;
  onEnd?: () => void;
  /** The highest quality, in lines (0: automatic; #79, #93). */
  quality?: number;
  /** A card's preview (#80): with sound, looping, drawn inside the card. */
  preview?: boolean;
  /** Drawn in a TextureView, which can sit over other views (a preview, and the player it grows into). */
  texture?: boolean;
  /** The audio language chosen, by its rendition NAME (#93); none: the original. */
  audio?: string;
  /** Playback speed (#93); 1: normal. */
  rate?: number;
  /** Repetir (#93): start again at the end. */
  loop?: boolean;
};
export type VideoHandle = { seek: (seconds: number) => void };

export const Video = forwardRef<VideoHandle, VideoProps>(function Video(p, ref) {
  const v = useRef<VideoRef>(null);
  useImperativeHandle(ref, () => ({ seek: s => v.current?.seek(s) }), []);
  // ExoPlayer matches a title against the rendition's NAME; AVPlayer's "title" reads other metadata,
  // so there it goes by the LANGUAGE tag, which is as exact.
  const a = audioTrack(p.stream.audio, p.audio);
  const audio = !a ? undefined : Platform.OS === 'android' ? { type: SelectedTrackType.TITLE, value: a.name } : { type: SelectedTrackType.LANGUAGE, value: a.lang };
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
      selectedAudioTrack={audio}
      // Captions are drawn by the Player (captions.ts), never the stream's own (#93).
      selectedTextTrack={{ type: SelectedTrackType.DISABLED }}
      rate={p.rate ?? 1}
      // A preview has the player's cap too: changing it as the preview grows into the player made
      // ExoPlayer drop what it had buffered and stall (#99). It starts low and climbs on its own.
      maxBitRate={maxBitRate(p.stream, p.quality ?? 0)}
      repeat={!!p.preview || !!p.loop}
      // A TextureView draws inside the card (a SurfaceView would be behind the page).
      viewType={p.texture ? 0 : undefined}
      disableFocus={!!p.preview}
      // Its view is focusable by default: a preview's took the focus inside the card, so a DOWN
      // clicked and didn't move. The app's keys go to its own buttons, never to the video.
      focusable={false}
      hideShutterView
      shutterColor="transparent"
    />
  );
});

/** The cap for ExoPlayer/AVPlayer: the highest bitrate the HLS offers at that height or below (#93). */
function maxBitRate(stream: Stream, height: number): number | undefined {
  if (!height) return undefined;
  const q = stream.qualities.filter(x => x.height <= height);
  return q.length ? Math.max(...q.map(x => x.bandwidth)) : undefined;
}
