// The cards, as YouTube's TV app: a video (16:9 with its title and channel), a Short (9:16), a channel
// (round picture) and a page (Mi biblioteca's tiles: a playlist, Watch later, History…). Issue #73.
import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { get as settings } from './settings';
import { resumeAt } from './resume';
import { consumeLongPress } from './tv';
import { handOver, useHostedVideo } from './VideoHost';
import { Stream, stream } from './youtube';
import { C, u } from './ui';
import type { Card } from './youtube';
import { t } from './i18n';

export const ROW_GAP = u(24);

let focused: Card | null = null;
let focusedView: any = null;

/** Gives the focus back to the card that had it (after its menu closes). */
export function refocusCard() {
  const v = focusedView;
  setTimeout(() => (v?.requestTVFocus ? v.requestTVFocus() : v?.focus?.()), 0);
}

/** The card with the focus, for a long OK (its menu). */
export function focusedCard(): Card | null {
  return focused;
}

/** The width a card of this kind takes in a row (big: Inicio's first row). */
export function cardWidth(c: Card, big: boolean): number {
  if (c.kind === 'video' && c.short) return u(204);
  if (c.kind === 'channel') return u(204);
  return big ? u(480) : u(352);
}

// The focus preview (#80): resting on a video card plays it inside it, with sound, after a moment. One at a
// time (the TV has one hardware decoder), and it lets go before the real player opens.
const PREVIEW_AFTER = 1500;
/** Still resting on it this long after the focus came: the preview goes on in the player, full screen, as YouTube's TV app. */
const FULL_AFTER = 45000;
let previewOwner = 0;
let stopPreview: (() => void) | null = null;

export function CardView({ c, big, autoFocus, noPreview, onPress, onLongPress, onFocus }: { c: Card; big: boolean; autoFocus?: boolean; /** Under the player: its video holds the decoder. */ noPreview?: boolean; onPress: () => void; onLongPress?: () => void; onFocus?: () => void }) {
  const w = cardWidth(c, big);
  const view = useRef<any>(null);
  const [preview, setPreview] = useState<Stream | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fullTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewRef = useRef<Stream | null>(null);
  previewRef.current = preview;
  const me = useRef(0);
  /** Where the preview is: OK opens the player there (as YouTube's TV app). */
  const at = useRef(0);
  // The preview is the shared video (VideoHost), drawn over the thumbnail: measured where it is on screen.
  const hole = useRef<View>(null);
  const [rect, setRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const rectRef = useRef(rect);
  rectRef.current = rect;
  const hosted = useHostedVideo(preview && rect && c.kind === 'video' ? c.id : null, {
    stream: preview!,
    preview: true,
    paused: false,
    quality: settings().quality,
    style: rect ? { position: 'absolute', left: rect.x, top: rect.y, width: rect.w, height: rect.h, borderRadius: u(8) } : null,
    onProgress: t => (at.current = t),
    // From its first frame, as YouTube's TV app; a live one, from now.
    onLoad: () => {},
    onError: () => setPreview(null),
  });
  void hosted;
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    if (fullTimer.current) clearTimeout(fullTimer.current);
    timer.current = null;
    fullTimer.current = null;
    me.current = 0;
    setPreview(null);
    setRect(null);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (fullTimer.current) clearTimeout(fullTimer.current);
  }, []);
  // OK, or resting on it until FULL_AFTER: the player, where the preview is.
  const open = () => {
    const p = previewRef.current;
    if (p && rectRef.current && c.kind === 'video') {
      // The preview grows into the player: the same video goes on, full screen (VideoHost).
      if (timer.current) clearTimeout(timer.current);
      if (fullTimer.current) clearTimeout(fullTimer.current);
      handOver(c.id, p);
      resumeAt.delete(c.id);
      onPress();
    } else if (p) {
      if (c.kind === 'video' && !p.live && at.current > 1) resumeAt.set(c.id, at.current);
      // The preview's decoder goes first; the player opens a moment later.
      stop();
      setTimeout(onPress, 200);
    } else {
      stop();
      onPress();
    }
  };
  const startPreview = () => {
    if (noPreview || c.kind !== 'video' || c.short || !settings().previews) return;
    stopPreview?.();
    const token = ++previewOwner;
    me.current = token;
    at.current = 0;
    stopPreview = stop;
    timer.current = setTimeout(() => {
      stream(c.id).then(s => me.current === token && setPreview(s), () => {});
    }, PREVIEW_AFTER);
    // Only while its preview plays: a card that never got one stays a card.
    fullTimer.current = setTimeout(() => me.current === token && previewRef.current && open(), FULL_AFTER);
  };
  return (
    <Pressable
      ref={view}
      // @ts-expect-error dataSet is react-native-web's: the first focus on webOS (tv.web.tsx)
      dataSet={{ preferred: autoFocus ? '1' : '0' }}
      focusable
      hasTVPreferredFocus={autoFocus}
      onPress={() => {
        if (consumeLongPress()) return;
        open();
      }}
      onLongPress={onLongPress}
      delayLongPress={600}
      onFocus={() => { focused = c; focusedView = view.current; onFocus?.(); startPreview(); }}
      onBlur={() => { if (focused === c) focused = null; stop(); }}
      style={{ width: w, marginRight: ROW_GAP }}>
      {({ focused }) => {
        if (c.kind === 'channel') {
          return (
            <View style={{ alignItems: 'center' }}>
              <View style={[s.avatarBox, { width: w * 0.86, height: w * 0.86, borderRadius: w }, focused && s.focus]}>
                {c.thumb ? <Image source={{ uri: c.thumb }} style={s.fill} /> : null}
              </View>
              <Text numberOfLines={2} style={[s.title, s.center, focused && s.titleOn]}>{c.title}</Text>
              {c.detail ? <Text numberOfLines={1} style={[s.sub, s.center]}>{c.detail}</Text> : null}
            </View>
          );
        }
        if (c.kind === 'page') {
          const h = Math.round((w * 9) / 16);
          return (
            <>
              <View style={[s.thumbBox, { width: w, height: h, backgroundColor: c.gradient?.[1] ?? '#272727' }, focused && s.focus]}>
                {c.gradient ? <View style={[s.fill, { backgroundColor: c.gradient[0], opacity: 0.55 }]} /> : null}
                {c.thumb && !c.gradient ? <Image source={{ uri: c.thumb }} style={s.fill} /> : null}
                {c.gradient ? <Text numberOfLines={2} style={s.tileTitle}>{c.title}</Text> : null}
              </View>
              {!c.gradient ? <Text numberOfLines={2} style={[s.title, focused && s.titleOn]}>{c.title}</Text> : null}
              {c.detail ? <Text numberOfLines={1} style={s.sub}>{c.detail}</Text> : null}
            </>
          );
        }
        const h = c.short ? Math.round((w * 16) / 9) : Math.round((w * 9) / 16);
        return (
          <>
            <View style={[s.thumbBox, { width: w, height: h }, focused && s.focus]}>
              {c.thumb ? <Image source={{ uri: c.thumb }} style={s.fill} resizeMode="cover" /> : null}
              {preview && focused ? (
                <View
                  ref={hole}
                  collapsable={false}
                  style={s.fill}
                  onLayout={() => hole.current?.measureInWindow((x, y, ww, hh) => setRect({ x, y, w: ww, h: hh }))}
                />
              ) : null}
              {c.duration ? <Text style={s.duration}>{c.duration}</Text> : null}
              {c.live ? <Text style={[s.duration, s.live]}>{t.live}</Text> : null}
              {c.watched ? <View style={[s.watched, { width: `${c.watched}%` }]} /> : null}
            </View>
            <Text numberOfLines={2} style={[s.title, focused && s.titleOn]}>{c.title}</Text>
            {!c.short && c.channel ? <Text numberOfLines={1} style={s.sub}>{c.channel}</Text> : null}
            {!c.short && c.detail ? <Text numberOfLines={1} style={s.sub}>{c.detail}</Text> : null}
          </>
        );
      }}
    </Pressable>
  );
}

const s = StyleSheet.create({
  fill: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  thumbBox: { borderRadius: u(12), overflow: 'hidden', backgroundColor: '#222', borderWidth: u(4), borderColor: 'transparent' },
  avatarBox: { overflow: 'hidden', backgroundColor: '#222', borderWidth: u(4), borderColor: 'transparent', marginTop: u(8) },
  focus: { borderColor: C.focus },
  duration: { position: 'absolute', right: u(8), bottom: u(8), color: '#fff', fontSize: u(15), fontWeight: '600', backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: u(5), borderRadius: u(4), overflow: 'hidden' },
  live: { backgroundColor: '#cc0000' },
  watched: { position: 'absolute', left: 0, bottom: 0, height: u(4), backgroundColor: C.red },
  title: { color: '#ddd', fontSize: u(22), fontWeight: '600', marginTop: u(14), lineHeight: u(30) },
  titleOn: { color: '#fff' },
  center: { textAlign: 'center' },
  sub: { color: C.sub, fontSize: u(16), marginTop: u(4) },
  tileTitle: { position: 'absolute', left: u(20), right: u(20), bottom: u(18), color: '#fff', fontSize: u(26), fontWeight: '700' },
});
