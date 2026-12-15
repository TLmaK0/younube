// The one video on screen, drawn above the page: a card's preview (over its thumbnail) and the player
// (full screen) are the same video, so resting on a card or pressing OK makes the preview grow into the
// player without stopping or loading again, as YouTube's TV app. Whoever shows it claims it with a key
// (the video's id); a claim with the key the video already has takes it over as it is.
import React, { useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Video, VideoHandle, VideoProps } from './Video';
import type { Stream } from './youtube';

export type HostedProps = Omit<VideoProps, 'style'> & { style: StyleProp<ViewStyle> };

type Claim = { key: string; token: number; props: { current: HostedProps } };

let claim: Claim | null = null;
let tokens = 0;
let video: VideoHandle | null = null;
/** How it was first drawn (a preview's TextureView) and its length, while the key stays. */
let shownKey = '';
let texture = false;
let duration: number | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(f => f());

function take(key: string, props: { current: HostedProps }): number {
  const token = ++tokens;
  claim = { key, token, props };
  if (key !== shownKey) {
    shownKey = key;
    texture = !!props.current.preview;
    duration = null;
  } else if (duration !== null) {
    // It is already loaded: its new owner hears its length as if it had just loaded.
    const d = duration;
    setTimeout(() => claim?.token === token && claim.props.current.onLoad(d), 0);
  }
  notify();
  return token;
}

function release(token: number) {
  if (claim?.token !== token) return;
  // The video stays known until the host draws nothing: a player taking it over in the same moment
  // (the page going as the player comes) finds it as it was.
  claim = null;
  notify();
}

/**
 * Shows `props` in the shared video while `key` is set; the same key as the video already shown takes
 * it over without loading again. Returns its handle (seek).
 */
export function useHostedVideo(key: string | null, props: HostedProps): { current: VideoHandle | null } {
  const ref = useRef(props);
  ref.current = props;
  const token = useRef(0);
  // Layout effects: the player taking the video over resizes it in the same frame the page goes, not
  // a moment later with the video still small where the card was.
  useLayoutEffect(() => {
    if (!key) return;
    token.current = take(key, ref);
    return () => release(token.current);
  }, [key]);
  // The owner's props change as it renders (position, paused, quality…).
  useLayoutEffect(() => {
    if (key && claim?.token === token.current) notify();
  });
  return useRef({ seek: (s: number) => { if (claim?.token === token.current) video?.seek(s); } } as VideoHandle);
}

/** Where the shared video is drawn: once, between the page and what goes over it (the player's controls, menus). */
export function VideoHost() {
  const [, render] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    listeners.add(render);
    return () => void listeners.delete(render);
  }, []);
  useEffect(() => {
    if (!claim) shownKey = '';
  });
  // The owner's props are its latest render's: a preview that just ended has no stream any more,
  // though its release (a layout effect) comes after; drawing it then crashed the app.
  if (!claim || !claim.props.current.stream) return null;
  const c = claim;
  const p = c.props.current;
  // Every event goes to whoever has it now.
  const now = () => (claim?.key === c.key ? claim.props.current : null);
  return (
    <View pointerEvents="none" style={[p.style, s.clip]}>
      <Video
        key={c.key}
        ref={v => void (video = v)}
        {...p}
        texture={texture}
        style={StyleSheet.absoluteFill}
        onProgress={(t, sk, b) => now()?.onProgress(t, sk, b)}
        onLoad={d => {
          duration = d;
          now()?.onLoad(d);
        }}
        onError={m => now()?.onError(m)}
        onEnd={() => now()?.onEnd?.()}
      />
    </View>
  );
}

/** The stream a preview handed to the player it grows into, so it doesn't ask for it again. */
let handed: { id: string; stream: Stream } | null = null;
export function handOver(id: string, stream: Stream) {
  handed = { id, stream };
}
export function takeHanded(id: string): Stream | null {
  const h = handed?.id === id ? handed.stream : null;
  handed = null;
  return h;
}

const s = StyleSheet.create({ clip: { overflow: 'hidden' } });
