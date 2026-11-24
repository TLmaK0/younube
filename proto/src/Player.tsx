// The player, as YouTube's TV app: the video full screen; OK shows the title, the bar and the buttons;
// LEFT/RIGHT on the bar seek, faster the longer they are held (as #70 on Android). Issue #73 prototype.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Platform, Pressable, StyleSheet, Text, useTVEventHandler, View } from 'react-native';
import VideoView, { VideoRef } from 'react-native-video';
import { Icon } from './Icon';
import { C, u } from './ui';
import { Stream, stream, Video } from './youtube';

const HIDE_AFTER = 5000;

export function Player({ video, onBack }: { video: Video; onBack: () => void }) {
  const [s, setS] = useState<Stream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [pos, setPos] = useState(0); // seconds
  const [len, setLen] = useState(0); // duration, or the live window
  const [scrub, setScrub] = useState<number | null>(null); // where the bar is going while seeking
  const [overlay, setOverlay] = useState(true);
  const [barFocused, setBarFocused] = useState(false);
  const ref = useRef<VideoRef>(null);
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seekDone = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef({ key: '', since: 0, last: 0 });

  useEffect(() => {
    stream(video.id).then(setS, e => setError(String(e?.message ?? e)));
  }, [video.id]);

  const keepOverlay = useCallback(() => {
    setOverlay(true);
    if (hide.current) clearTimeout(hide.current);
    hide.current = setTimeout(() => setOverlay(false), HIDE_AFTER);
  }, []);

  useEffect(() => {
    keepOverlay();
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (overlayRef.current) {
        setOverlay(false);
        return true;
      }
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [keepOverlay, onBack]);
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
    scrubRef.current = to;
    keepOverlay();
    if (seekDone.current) clearTimeout(seekDone.current);
    seekDone.current = setTimeout(() => {
      ref.current?.seek(to);
      setPos(to);
      setScrub(null);
      scrubRef.current = null;
    }, 600);
  };
  const scrubRef = useRef<number | null>(null);

  useTVEventHandler(evt => {
    // Android TV sends each key twice, down (0) and up (1); tvOS sends presses once, as 1 (checked
    // on the simulator): act on Android's down and on everything tvOS sends but a press's start.
    if (!evt || evt.eventKeyAction === (Platform.OS === 'android' ? 1 : 0)) return;
    const t = evt.eventType;
    if (t === 'playPause') {
      setPaused(p => !p);
      keepOverlay();
    } else if (!overlayRef.current && (t === 'left' || t === 'right')) {
      seekBy(t);
    } else if (overlayRef.current && barFocused && (t === 'left' || t === 'right')) {
      seekBy(t);
    } else if (t === 'select' || t === 'up' || t === 'down' || t === 'left' || t === 'right') {
      keepOverlay();
    }
  });

  const shown = scrub ?? pos;
  const pct = len > 0 ? Math.min(100, (shown / len) * 100) : 0;

  return (
    <View style={st.screen}>
      {s ? (
        <VideoView
          ref={ref}
          source={{ uri: s.url, type: 'm3u8' } as any}
          style={StyleSheet.absoluteFill}
          paused={paused}
          resizeMode="contain"
          onProgress={p => {
            setPos(p.currentTime);
            setLen(s.live ? p.seekableDuration : p.playableDuration > 0 ? Math.max(len, p.seekableDuration) : len);
          }}
          onLoad={d => setLen(s.live ? d.duration || 0 : d.duration)}
          onError={e => setError(JSON.stringify(e.error).slice(0, 300))}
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
          <View style={st.shadeTop} />
          <View style={st.shadeBottom} />
          <Text style={st.title} numberOfLines={2}>
            {s?.title ?? video.title}
          </Text>
          <Text style={st.meta}>{[s?.channel ?? video.channel, s?.detail].filter(Boolean).join(' • ')}</Text>
          <View style={{ flex: 1 }} />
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
              <View style={[st.barFill, { width: `${pct}%` }]} />
              {barFocused ? <View style={[st.knob, { left: `${pct}%` }]} /> : null}
            </View>
          </Pressable>
          <View style={st.controls}>
            <Round name="prev" onPress={() => {}} />
            <Pressable
              focusable
              hasTVPreferredFocus
              onPress={() => {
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
  shadeTop: { position: 'absolute', left: 0, right: 0, top: 0, height: u(200), backgroundColor: 'rgba(0,0,0,0.45)' },
  shadeBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: u(300), backgroundColor: 'rgba(0,0,0,0.55)' },
  title: { color: '#fff', fontSize: u(26), fontWeight: '700', lineHeight: u(38), maxWidth: u(760) },
  meta: { color: '#ddd', fontSize: u(16), marginTop: u(6) },
  times: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: u(10) },
  time: { color: '#ddd', fontSize: u(15) },
  barTouch: { height: u(24), justifyContent: 'center' },
  bar: { height: u(5), borderRadius: u(3), backgroundColor: 'rgba(255,255,255,0.3)' },
  barFill: { height: '100%', borderRadius: u(3), backgroundColor: C.red },
  knob: { position: 'absolute', top: -u(6), width: u(16), height: u(16), marginLeft: -u(8), borderRadius: u(8), backgroundColor: C.red },
  controls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: u(18) },
  play: { width: u(64), height: u(64), borderRadius: u(32), backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginHorizontal: u(14) },
  playFocus: { backgroundColor: '#fff' },
  round: { width: u(48), height: u(48), borderRadius: u(24), backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  roundFocus: { backgroundColor: '#fff' },
});
