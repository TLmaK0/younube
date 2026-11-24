// The player, as YouTube's TV app: the video full screen; OK shows the title, the bar and the buttons;
// LEFT/RIGHT on the bar seek, faster the longer they are held (as #70 on Android). Issue #73 prototype.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useBack, useRemote } from './tv';
import { Video as VideoView, VideoHandle } from './Video';
import { Icon } from './Icon';
import { C, u } from './ui';
import { Frame, frameAt, Stream, stream, Video } from './youtube';

const HIDE_AFTER = 5000;

export function Player({ video, onBack }: { video: Video; onBack: () => void }) {
  const [s, setS] = useState<Stream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [pos, setPos] = useState(0); // seconds
  const [len, setLen] = useState(0); // duration, or the live window
  const [buf, setBuf] = useState(0); // buffered up to
  const [scrub, setScrub] = useState<number | null>(null); // where the bar is going while seeking
  const [overlay, setOverlay] = useState(true);
  const [barFocused, setBarFocused] = useState(false);
  const barFocusedRef = useRef(false);
  barFocusedRef.current = barFocused;
  const ref = useRef<VideoHandle>(null);
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seekDone = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [preview, setPreview] = useState<{ at: number; frame: Frame | null } | null>(null);
  const previewHide = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef({ key: '', since: 0, last: 0 });

  useEffect(() => {
    stream(video.id).then(setS, e => setError(String(e?.message ?? e)));
  }, [video.id]);

  const shownAt = useRef(0);
  const keepOverlay = useCallback(() => {
    if (!overlayRef.current) shownAt.current = Date.now();
    setOverlay(true);
    if (hide.current) clearTimeout(hide.current);
    hide.current = setTimeout(() => setOverlay(false), HIDE_AFTER);
  }, []);

  useEffect(() => {
    keepOverlay();
  }, [keepOverlay]);
  useBack(
    useCallback(() => {
      if (overlayRef.current) {
        setOverlay(false);
        return true;
      }
      onBack();
      return true;
    }, [onBack]),
  );
  const overlayRef = useRef(overlay);
  overlayRef.current = overlay;

  /** How far one LEFT/RIGHT moves: 10 s on a tap, faster per second held (the Android app's #70 steps). */
  const step = (key: string) => {
    const now = Date.now();
    const h = held.current;
    const repeat = h.key === key && now - h.last < 250; // a remote repeats a held key every 50-200 ms
    if (!repeat) h.since = now;
    const dt = repeat ? Math.min(500, now - h.last) : 0;
    h.key = key;
    h.last = now;
    const heldMs = now - h.since;
    let perSecond = 0;
    if (repeat && heldMs >= 1000) perSecond = heldMs < 2000 ? 120 : heldMs < 3000 ? 300 : heldMs < 4000 || !len ? 600 : Math.max(600, len / 8);
    return Math.max(10, (perSecond * dt) / 1000);
  };

  const seekBy = (key: 'left' | 'right') => {
    const by = step(key) * (key === 'right' ? 1 : -1);
    const from = scrubRef.current ?? pos;
    const to = Math.max(0, Math.min(len ? len - 1 : from + by, from + by));
    setScrub(to);
    showPreview(to);
    scrubRef.current = to;
    keepOverlay();
    if (seekDone.current) clearTimeout(seekDone.current);
    seekDone.current = setTimeout(() => {
      ref.current?.seek(to);
      setPos(to);
      setScrub(null);
      if (previewHide.current) clearTimeout(previewHide.current);
      previewHide.current = setTimeout(() => setPreview(null), 1200); // as the Android app: a moment after
      scrubRef.current = null;
    }, 600);
  };
  const scrubRef = useRef<number | null>(null);

  const holding = useRef<ReturnType<typeof setInterval> | null>(null);
  const seekable = () => !overlayRef.current || barFocusedRef.current;
  useRemote(
    t => {
      if (t === 'playPause') {
        setPaused(p => !p);
        keepOverlay();
      } else if ((t === 'left' || t === 'right') && seekable()) {
        seekBy(t);
      } else {
        keepOverlay();
      }
    },
    (t, held) => {
      // A held key: keep seeking every 100 ms; step() speeds up the longer it lasts (as #70).
      if (holding.current) clearInterval(holding.current);
      holding.current = null;
      if (held && seekable()) holding.current = setInterval(() => seekBy(t), 100);
    },
  );
  useEffect(() => () => { if (holding.current) clearInterval(holding.current); }, []);

  /** The frame of the position being sought, from YouTube's storyboard (#75). */
  function showPreview(at: number) {
    if (previewHide.current) clearTimeout(previewHide.current);
    setPreview(p => ({ at, frame: p?.frame ?? null }));
    const sb = s?.storyboard;
    if (!sb) return;
    frameAt(sb, at).then(f => setPreview(p => (p && p.at === at ? { at, frame: f } : p)), () => {});
  }

  const shown = scrub ?? pos;
  // As YouTube's TV app: a live stream at its live edge fills the bar (the window YouTube serves is
  // ~30 s and the player stays some seconds behind its end); only going back shows where you are.
  const atLiveEdge = !!s?.live && scrub === null && len - shown < 30;
  const pct = atLiveEdge ? 100 : len > 0 ? Math.min(100, (shown / len) * 100) : 0;
  const bufPct = s?.live ? 100 : len > 0 ? Math.min(100, (buf / len) * 100) : 0;

  return (
    <View style={st.screen}>
      {s ? (
        <VideoView
          ref={ref}
          stream={s}
          style={StyleSheet.absoluteFill}
          paused={paused}
          onProgress={(time, seekable, buffered) => {
            setPos(time);
            setBuf(buffered);
            if (s.live || seekable > len) setLen(seekable);
          }}
          onLoad={d => setLen(d)}
          onError={setError}
        />
      ) : null}
      {!s && !error ? <ActivityIndicator color="#fff" size="large" style={st.center} /> : null}
      {error ? <Text style={st.error}>{error}</Text> : null}
      {!overlay ? (
        // With nothing focusable on screen tvOS delivers no presses: this takes the focus while the
        // controls are hidden, so OK shows them and LEFT/RIGHT seek.
        <Pressable focusable hasTVPreferredFocus style={StyleSheet.absoluteFill} onPress={keepOverlay} />
      ) : null}
      {overlay ? (
        <View style={st.overlay}>
          <Shade top />
          <Shade />
          <Text style={st.title} numberOfLines={2}>
            {s?.title ?? video.title}
          </Text>
          <Text style={st.meta}>{[s?.channel ?? video.channel, s?.detail].filter(Boolean).join(' • ')}</Text>
          <View style={{ flex: 1 }} />
          {preview ? <FramePreview frame={preview.frame} pct={pct} label={s?.live ? '-' + clock(Math.max(0, len - preview.at)) : clock(preview.at)} /> : null}
          <View style={st.times}>
            <Text style={st.time}>{s?.live ? 'EN DIRECTO' : clock(shown)}</Text>
            <Text style={st.time}>{s?.live ? (len ? '-' + clock(Math.max(0, len - shown)) : '') : clock(len)}</Text>
          </View>
          <Pressable
            focusable
            onFocus={() => setBarFocused(true)}
            onBlur={() => setBarFocused(false)}
            style={st.barTouch}>
            <View style={st.bar}>
              <View style={[st.barBuffered, { width: `${bufPct}%` }]} />
              {/* White while just watching, red with the knob while moving through the video. */}
              <View style={[st.barFill, { width: `${pct}%` }, barFocused && st.barFillActive]} />
              {barFocused ? <View style={[st.knob, { left: `${pct}%` }]} /> : null}
            </View>
          </Pressable>
          <View style={st.controls}>
            <Round name="prev" onPress={() => {}} />
            <Pressable
              focusable
              hasTVPreferredFocus
              onPress={() => {
                // The OK that showed the controls ends on this button: not a press of it.
                if (Date.now() - shownAt.current < 500) return;
                setPaused(p => !p);
                keepOverlay();
              }}
              style={({ focused }) => [st.play, focused && st.playFocus]}>
              {({ focused }) => <Icon name={paused ? 'play' : 'pause'} size={u(30)} color={focused ? '#000' : '#fff'} />}
            </Pressable>
            <Round name="next" onPress={() => {}} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Round({ name, onPress }: { name: string; onPress: () => void }) {
  return (
    <Pressable focusable onPress={onPress} style={({ focused }) => [st.round, focused && st.roundFocus]}>
      {({ focused }) => <Icon name={name} size={u(24)} color={focused ? '#000' : '#fff'} />}
    </Pressable>
  );
}

/** YouTube's shade behind the controls: dark at the edge, fading out, no visible band (#74). */
function Shade({ top }: { top?: boolean }) {
  const h = top ? u(240) : u(330);
  const id = top ? 'shadeTop' : 'shadeBottom';
  return (
    <View pointerEvents="none" style={[st.shade, top ? { top: 0, height: h } : { bottom: 0, height: h }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1={top ? '0' : '1'} x2="0" y2={top ? '1' : '0'}>
            <Stop offset="0" stopColor="#000" stopOpacity={top ? 0.7 : 0.85} />
            <Stop offset="0.55" stopColor="#000" stopOpacity={top ? 0.3 : 0.45} />
            <Stop offset="1" stopColor="#000" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const PREVIEW_W = u(224);
const PREVIEW_H = u(126);

/** The frame above the knob: cut out of its storyboard sheet by a clipped box. */
function FramePreview({ frame, pct, label }: { frame: Frame | null; pct: number; label: string }) {
  const barW = Dimensions.get('window').width - 2 * u(64) || 1;
  const left = Math.max(0, Math.min(barW - PREVIEW_W, (pct / 100) * barW - PREVIEW_W / 2));
  const k = frame ? PREVIEW_W / frame.w : 1;
  return (
    <View style={[st.preview, { marginLeft: left }]}>
      <View style={st.frame}>
        {frame ? (
          <Image
            source={{ uri: frame.url }}
            style={{ position: 'absolute', width: frame.sheetW * k, height: frame.sheetH * k, left: -frame.x * k, top: -frame.y * k }}
          />
        ) : null}
      </View>
      <Text style={st.previewTime}>{label}</Text>
    </View>
  );
}

function clock(sec: number) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = String(sec % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  center: { position: 'absolute', top: '45%', alignSelf: 'center' },
  error: { position: 'absolute', top: '40%', left: u(64), right: u(64), color: '#f88', fontSize: u(20), textAlign: 'center' },
  overlay: { ...StyleSheet.absoluteFillObject, paddingHorizontal: u(64), paddingTop: u(64), paddingBottom: u(40) },
  shade: { position: 'absolute', left: 0, right: 0 },
  preview: { width: PREVIEW_W, alignItems: 'center', marginBottom: u(8) },
  frame: { width: PREVIEW_W, height: PREVIEW_H, borderRadius: u(8), overflow: 'hidden', borderWidth: u(2), borderColor: '#fff', backgroundColor: '#111' },
  previewTime: { color: '#fff', fontSize: u(18), fontWeight: '600', marginTop: u(6) },
  title: { color: '#fff', fontSize: u(26), fontWeight: '700', lineHeight: u(38), maxWidth: u(760) },
  meta: { color: '#ddd', fontSize: u(16), marginTop: u(6) },
  times: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: u(10) },
  time: { color: '#ddd', fontSize: u(15) },
  barTouch: { height: u(24), justifyContent: 'center' },
  bar: { height: u(5), borderRadius: u(3), backgroundColor: 'rgba(255,255,255,0.25)' },
  barBuffered: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: u(3), backgroundColor: 'rgba(255,255,255,0.45)' },
  barFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: u(3), backgroundColor: '#fff' },
  barFillActive: { backgroundColor: C.red },
  knob: { position: 'absolute', top: -u(6), width: u(16), height: u(16), marginLeft: -u(8), borderRadius: u(8), backgroundColor: C.red },
  controls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: u(18) },
  play: { width: u(64), height: u(64), borderRadius: u(32), backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginHorizontal: u(14) },
  playFocus: { backgroundColor: '#fff' },
  round: { width: u(48), height: u(48), borderRadius: u(24), backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  roundFocus: { backgroundColor: '#fff' },
});
