// The player, as YouTube's TV app: the video full screen; OK shows the title, the bar and the buttons;
// LEFT/RIGHT on the bar seek, faster the longer they are held (as #70 on Android). Issue #73.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useBack, useRemote } from './tv';
import type { VideoHandle } from './Video';
import { takeHanded, useHostedVideo } from './VideoHost';
import { Icon } from './Icon';
import { resumeAt } from './resume';
import { C, u } from './ui';
import { Row, useRowScroll } from './Page';
import { useSettings } from './settings';
import { audioTrack, captionsFor } from './audio';
import { Cue, cueAt } from './captions';
import { PlayerSettings, SHRUNK } from './PlayerSettings';
import { Tracking, track } from './tracking';
import { toast } from './Toast';
import { captionCues, Card, Frame, frameAt, likeCommand, run, Shelf, Stream, stream, Video, Watch, watch, watchLaterCommand } from './youtube';

const HIDE_AFTER = 5000;


export function Player({ video, onBack, onOpen, onMenu, onChannel }: { video: Video; onBack: () => void; onOpen: (c: Card) => void; onMenu: (c: Card) => void; onChannel: (id: string) => void }) {
  const settings = useSettings();
  // The account's history (#81): started once playing, watch time every 20 s, final on pause/end/leave.
  const tracking = useRef<Tracking | null>(null);
  const trackStarted = useRef(false);
  const lenRef = useRef(0);
  const [w, setW] = useState<Watch | null>(null);
  const [like, setLike] = useState('INDIFFERENT');
  const [subscribed, setSubscribed] = useState(false);
  const [saved, setSaved] = useState(false);
  const [related, setRelated] = useState(false);
  const relatedRef = useRef(false);
  relatedRef.current = related;
  const controlsFocused = useRef(false);
  const relatedRow = useRef(0);
  // Grown from a card's preview: its stream, and its video going on (VideoHost).
  const [s, setS] = useState<Stream | null>(() => takeHanded(video.id));
  const handed = useRef(!!s);
  const posRef = useRef(0);
  const liveRef = useRef(false);
  liveRef.current = !!s?.live;
  const [error, setError] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [pos, setPos] = useState(0); // seconds
  const [len, setLen] = useState(0); // duration, or the live window
  const [buf, setBuf] = useState(0); // buffered up to
  const [scrub, setScrub] = useState<number | null>(null); // where the bar is going while seeking
  // Grown from a preview the video just goes on, without its controls, as YouTube's TV app.
  const [overlay, setOverlay] = useState(() => !handed.current);
  const [barFocused, setBarFocused] = useState(false);
  const barFocusedRef = useRef(false);
  barFocusedRef.current = barFocused;
  const ref = useRef<VideoHandle>(null);
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seekDone = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [preview, setPreview] = useState<{ at: number; frame: Frame | null } | null>(null);
  const previewHide = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef({ key: '', since: 0, last: 0 });
  // The CC and ⚙ choices (#93), for this video: audio by rendition NAME (none: the original),
  // captions by NAME (none: off), speed, repeat, and a quality over Configuración's (#79).
  const [audio, setAudio] = useState<string | undefined>();
  const [captions, setCaptions] = useState<string | undefined>();
  const lastCaptions = useRef<string | undefined>(undefined);
  const [rate, setRate] = useState(1);
  const [loop, setLoop] = useState(false);
  const [quality, setQuality] = useState<number | null>(null);
  const [menu, setMenuOpen] = useState(false);
  const [cues, setCues] = useState<Cue[] | null>(null);
  // The chosen track's cues, drawn over the video (captions.ts); a failed download says so.
  useEffect(() => {
    setCues(null);
    const c = s?.captions.find(t => t.name === captions);
    if (!c) return;
    let gone = false;
    captionCues(c.url).then(
      x => { if (!gone) setCues(x); },
      e => { if (!gone) toast('No se pudieron cargar los subtítulos: ' + String(e?.message ?? e)); },
    );
    return () => { gone = true; };
  }, [captions, s]);
  const menuRef = useRef(false);
  menuRef.current = menu;

  useEffect(() => {
    if (!handed.current) stream(video.id).then(setS, e => setError(String(e?.message ?? e)));
    track(video.id).then(t => (tracking.current = t), () => {});
    watch(video.id).then(
      x => {
        setW(x);
        setLike(x.likeStatus);
        setSubscribed(!!x.subscribed);
      },
      () => {},
    );
    return () => {
      if (trackStarted.current) tracking.current?.final(posRef.current, lenRef.current);
      if (!liveRef.current && posRef.current > 5) resumeAt.set(video.id, posRef.current);
    };
  }, [video.id]);

  const shownAt = useRef(0);
  const keepOverlay = useCallback(() => {
    if (!overlayRef.current) shownAt.current = Date.now();
    setOverlay(true);
    if (hide.current) clearTimeout(hide.current);
    hide.current = setTimeout(() => { if (!relatedRef.current && !menuRef.current) setOverlay(false); }, HIDE_AFTER);
  }, []);

  useEffect(() => {
    if (!handed.current) keepOverlay();
  }, [keepOverlay]);
  useBack(
    useCallback(() => {
      if (relatedRef.current) {
        setRelated(false);
        keepOverlay();
        return true;
      }
      if (overlayRef.current) {
        setOverlay(false);
        return true;
      }
      onBack();
      return true;
    }, [onBack, keepOverlay]),
  );
  const overlayRef = useRef(overlay);
  overlayRef.current = overlay;

  /** How far one LEFT/RIGHT moves: 10 s on a tap, faster per second held (the former Java app's #70 steps). */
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
      previewHide.current = setTimeout(() => setPreview(null), 1200); // as the former Java app: a moment after
      scrubRef.current = null;
    }, 600);
  };
  const scrubRef = useRef<number | null>(null);

  const holding = useRef<ReturnType<typeof setInterval> | null>(null);
  const seekable = () => (!overlayRef.current || barFocusedRef.current) && !relatedRef.current;
  useRemote(
    t => {
      // A CC/⚙ menu (#93) has the keys: nothing behind it seeks or opens the related rows.
      if (menuRef.current) return;
      if (t === 'playPause') {
        setPaused(p => !p);
        keepOverlay();
      } else if (t === 'down' && overlayRef.current && controlsFocused.current && !relatedRef.current && w?.related.length) {
        setRelated(true);
      } else if (t === 'up' && relatedRef.current && relatedRow.current === 0) {
        setRelated(false);
        keepOverlay();
      } else if ((t === 'left' || t === 'right') && seekable() && !relatedRef.current) {
        seekBy(t);
      } else {
        keepOverlay();
      }
    },
    (t, held) => {
      // A held key: keep seeking every 100 ms; step() speeds up the longer it lasts (as #70).
      if (holding.current) clearInterval(holding.current);
      holding.current = null;
      if (held && seekable() && !menuRef.current) holding.current = setInterval(() => seekBy(t), 100);
    },
  );
  useEffect(() => () => { if (holding.current) clearInterval(holding.current); }, []);

  const act = (command: any, said: string, undo: () => void) =>
    run(command).then(() => toast(said), e => { undo(); toast('No se pudo: ' + String(e?.message ?? e)); });
  const toggleLike = (status: 'LIKE' | 'DISLIKE') => {
    const before = like;
    const next = like === status ? 'INDIFFERENT' : status;
    setLike(next);
    act(likeCommand(video.id, next as any), next === 'LIKE' ? 'Te gusta este vídeo' : next === 'DISLIKE' ? 'No te gusta este vídeo' : 'Valoración quitada', () => setLike(before));
  };
  const toggleSubscribe = () => {
    if (!w) return;
    const now = !subscribed;
    setSubscribed(now);
    act(now ? w.subscribe : w.unsubscribe, now ? 'Suscrito a ' + (w.channel ?? 'el canal') : 'Suscripción cancelada', () => setSubscribed(!now));
  };
  const toggleSave = () => {
    const now = !saved;
    setSaved(now);
    act(watchLaterCommand(video.id, now), now ? 'Guardado en Ver más tarde' : 'Quitado de Ver más tarde', () => setSaved(!now));
  };
  /** Opens the first related video; false when there is none. */
  const nextVideo = (): boolean => {
    const first = w?.related.flatMap(r => r.items).find(c => c.kind === 'video');
    if (first) onOpen(first);
    return !!first;
  };
  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    keepOverlay();
  }, [keepOverlay]);

  /** CC (#93), as YouTube's TV app: turns captions on and off; a video without any says so. */
  function toggleCaptions() {
    const list = s?.captions ?? [];
    if (!list.length) {
      toast('Este vídeo no tiene subtítulos');
      return;
    }
    if (captions) {
      setCaptions(undefined);
      return;
    }
    const c = captionsFor(list, lastCaptions.current, audioTrack(s?.audio ?? [], audio)?.lang ?? s?.audio[0]?.lang);
    if (c) chooseCaptions(c.name);
  }
  function chooseCaptions(name: string | undefined) {
    if (name) lastCaptions.current = name;
    setCaptions(name);
  }

  const focusControls = { onFocus: () => (controlsFocused.current = true), onBlur: () => (controlsFocused.current = false) };

  /** The frame of the position being sought, from YouTube's storyboard (#75). */
  function showPreview(at: number) {
    if (previewHide.current) clearTimeout(previewHide.current);
    setPreview(p => ({ at, frame: p?.frame ?? null }));
    const sb = s?.storyboard;
    if (!sb) return;
    frameAt(sb, at).then(f => setPreview(p => (p && p.at === at ? { at, frame: f } : p)), () => {});
  }

  lenRef.current = len;
  useEffect(() => {
    if (paused && trackStarted.current) tracking.current?.final(posRef.current, lenRef.current);
  }, [paused]);

  const shown = scrub ?? pos;
  // As YouTube's TV app: a live stream at its live edge fills the bar (the window YouTube serves is
  // ~30 s and the player stays some seconds behind its end); only going back shows where you are.
  const atLiveEdge = !!s?.live && scrub === null && len - shown < 30;
  const pct = atLiveEdge ? 100 : len > 0 ? Math.min(100, (shown / len) * 100) : 0;
  const bufPct = s?.live ? 100 : len > 0 ? Math.min(100, (buf / len) * 100) : 0;

  // The video is the shared one (VideoHost), drawn under this screen's controls.
  const hosted = useHostedVideo(s ? video.id : null, {
    stream: s!,
    style: menu ? SHRUNK : st.full,
    paused,
    onProgress: (time, seekable, buffered) => {
      if (!s) return;
      setPos(time);
      posRef.current = time;
      if (time > 0 && tracking.current) {
        if (!trackStarted.current) {
          trackStarted.current = true;
          tracking.current.started(time);
        } else if (!paused) {
          tracking.current.progress(time, lenRef.current);
        }
      }
      setBuf(buffered);
      if (s.live || seekable > len) setLen(seekable);
    },
    onLoad: d => {
      setLen(d);
      const at = resumeAt.get(video.id);
      if (at && s && !s.live) {
        resumeAt.delete(video.id);
        ref.current?.seek(at);
      }
    },
    onError: setError,
    quality: quality ?? settings.quality,
    audio,
    rate,
    loop,
    onEnd: () => {
      if (trackStarted.current) tracking.current?.final(lenRef.current, lenRef.current);
      // Autoplay (#79): the next related video; otherwise (or with none) the controls stay up.
      if (!(settings.autoplay && nextVideo())) keepOverlay();
    },
  });
  ref.current = hosted.current;

  return (
    <View style={[st.screen, menu && st.screenMenu, s && st.screenClear]}>
      {!s && !error ? <ActivityIndicator color="#fff" size="large" style={st.center} /> : null}
      {error ? <Text style={st.error}>{error}</Text> : null}
      {!overlay && !menu ? (
        // With nothing focusable on screen tvOS delivers no presses: this takes the focus while the
        // controls are hidden, so OK shows them and LEFT/RIGHT seek.
        <Pressable focusable hasTVPreferredFocus style={StyleSheet.absoluteFill} onPress={keepOverlay} />
      ) : null}
      {overlay && !menu ? (
        <View style={st.overlay}>
          <Shade top />
          <Shade />
          <Text style={st.title} numberOfLines={2}>
            {s?.title ?? video.title}
          </Text>
          <View style={st.metaRow}>
            {/* A dubbed video says so before its channel, as YouTube's app (player-controls-dubbed.png). */}
            {s?.audio.length ? <Text style={st.dubbed}>Doblado</Text> : null}
            <Text style={st.meta}>{[s?.channel ?? video.channel, s?.detail].filter(Boolean).join(' • ')}</Text>
          </View>
          <View style={{ flex: 1 }} />
          {related && w ? (
            <View style={st.related}>
              <FlatListRows rows={w.related} onOpen={onOpen} onMenu={onMenu} onRow={i => (relatedRow.current = i)} />
            </View>
          ) : null}
          {!related && preview ? <FramePreview frame={preview.frame} pct={pct} label={s?.live ? '-' + clock(Math.max(0, len - preview.at)) : clock(preview.at)} /> : null}
          {!related ? <View style={st.times}>
            <Text style={st.time}>{s?.live ? 'EN DIRECTO' : clock(shown)}</Text>
            <Text style={st.time}>{s?.live ? (len ? '-' + clock(Math.max(0, len - shown)) : '') : clock(len)}</Text>
          </View> : null}
          {!related ? <Pressable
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
          </Pressable> : null}
          {!related ? (
            <View style={st.controls}>
              <View style={st.side}>
                {w?.avatar ? (
                  <Pressable focusable {...focusControls} onPress={() => w.channelId && onChannel(w.channelId)} style={({ focused }) => [st.avatarRing, focused && st.avatarRingOn]}>
                    <Image source={{ uri: w.avatar }} style={st.avatar} />
                  </Pressable>
                ) : null}
                {w?.subscribe || w?.unsubscribe ? (
                  <Pressable focusable {...focusControls} onPress={toggleSubscribe} style={({ focused }) => [st.pill, !subscribed && st.pillSubscribe, focused && st.pillOn]}>
                    {({ focused }) => <Text style={[st.pillText, (!subscribed || focused) && { color: '#000' }]}>{subscribed ? 'Suscrito' : 'Suscribirse'}</Text>}
                  </Pressable>
                ) : null}
              </View>
              <Round name="prev" focus={focusControls} onPress={() => { ref.current?.seek(0); keepOverlay(); }} />
              <Pressable
                focusable
                hasTVPreferredFocus
                {...focusControls}
                onPress={() => {
                  // The OK that showed the controls ends on this button: not a press of it.
                  if (Date.now() - shownAt.current < 500) return;
                  setPaused(p => !p);
                  keepOverlay();
                }}
                style={({ focused }) => [st.play, focused && st.playFocus]}>
                {({ focused }) => <Icon name={paused ? 'play' : 'pause'} size={u(30)} color={focused ? '#000' : '#fff'} />}
              </Pressable>
              <Round name="next" focus={focusControls} onPress={() => { nextVideo(); }} />
              <View style={[st.side, { justifyContent: 'flex-end' }]}>
                <Round name="like" on={like === 'LIKE'} focus={focusControls} onPress={() => toggleLike('LIKE')} />
                <Round name="dislike" on={like === 'DISLIKE'} focus={focusControls} onPress={() => toggleLike('DISLIKE')} />
                <Round name="bookmark" on={saved} focus={focusControls} onPress={toggleSave} />
                <View style={st.gap} />
                <Round name={captions ? 'cc' : 'cc_outline'} focus={focusControls} onPress={toggleCaptions} />
                <Round name="settings" focus={focusControls} onPress={() => setMenuOpen(true)} />
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
      {cues && !menu ? <Captions text={cueAt(cues, pos)} high={overlay} /> : null}
      {menu && s ? (
        <PlayerSettings
          quality={quality ?? settings.quality}
          captions={captions}
          audio={audioTrack(s.audio, audio)}
          rate={rate}
          loop={loop}
          qualities={s.qualities}
          captionTracks={s.captions}
          audioTracks={s.audio}
          onQuality={setQuality}
          onCaptions={chooseCaptions}
          onAudio={setAudio}
          onRate={setRate}
          onLoop={setLoop}
          onClose={closeMenu}
        />
      ) : null}
    </View>
  );
}


/** The captions' text, as YouTube's TV app draws them (player-cc-on.png): white on a dark box. */
function Captions({ text, high }: { text: string; high: boolean }) {
  if (!text) return null;
  return (
    <View pointerEvents="none" style={[st.captions, { bottom: high ? u(200) : u(56) }]}>
      <Text style={st.captionsText}>{text}</Text>
    </View>
  );
}

function Round({ name, on, focus, onPress }: { name: string; on?: boolean; focus?: { onFocus: () => void; onBlur: () => void }; onPress: () => void }) {
  return (
    <Pressable focusable {...focus} onPress={onPress} style={({ focused }) => [st.round, on && st.roundActive, focused && st.roundFocus]}>
      {({ focused }) => <Icon name={name} size={u(24)} color={focused ? '#000' : '#fff'} />}
    </Pressable>
  );
}

/** The related rows under the player (DOWN from the controls), as YouTube's TV app. */
function FlatListRows({ rows, onOpen, onMenu, onRow }: { rows: Shelf[]; onOpen: (c: Card) => void; onMenu: (c: Card) => void; onRow: (i: number) => void }) {
  const { list, onLayoutRow, focusRow } = useRowScroll<Shelf>();
  return (
    <FlatList
      focusable={false}
      removeClippedSubviews={false}
      scrollEnabled={false}
      ref={list}
      data={rows}
      keyExtractor={(r, i) => r.title + i}
      showsVerticalScrollIndicator={false}
      renderItem={({ item, index }) => (
        <View onLayout={e => onLayoutRow(index, e.nativeEvent.layout.height)}>
          <Row
            shelf={item}
            big={false}
            noPreview
            autoFocus={index === 0}
            onOpen={onOpen}
            onMenu={onMenu}
            onFocusRow={() => {
              onRow(index);
              focusRow(index);
            }}
          />
        </View>
      )}
    />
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
  // The video is drawn under this screen (VideoHost): it lets it through.
  screenClear: { backgroundColor: 'transparent' },
  full: { ...StyleSheet.absoluteFillObject, backgroundColor: '#000' },
  center: { position: 'absolute', top: '45%', alignSelf: 'center' },
  error: { position: 'absolute', top: '40%', left: u(64), right: u(64), color: '#f88', fontSize: u(20), textAlign: 'center' },
  overlay: { ...StyleSheet.absoluteFillObject, paddingHorizontal: u(64), paddingTop: u(64), paddingBottom: u(40) },
  shade: { position: 'absolute', left: 0, right: 0 },
  preview: { width: PREVIEW_W, alignItems: 'center', marginBottom: u(8) },
  frame: { width: PREVIEW_W, height: PREVIEW_H, borderRadius: u(8), overflow: 'hidden', borderWidth: u(2), borderColor: '#fff', backgroundColor: '#111' },
  previewTime: { color: '#fff', fontSize: u(18), fontWeight: '600', marginTop: u(6) },
  title: { color: '#fff', fontSize: u(26), fontWeight: '700', lineHeight: u(38), maxWidth: u(760) },
  screenMenu: { backgroundColor: '#0f0f0f' },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: u(6) },
  dubbed: { color: '#ddd', fontSize: u(14), backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: u(4), paddingHorizontal: u(6), paddingVertical: u(1), marginRight: u(8), overflow: 'hidden' },
  meta: { color: '#ddd', fontSize: u(16) },
  times: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: u(10) },
  time: { color: '#ddd', fontSize: u(15) },
  barTouch: { height: u(24), justifyContent: 'center' },
  bar: { height: u(5), borderRadius: u(3), backgroundColor: 'rgba(255,255,255,0.25)' },
  barBuffered: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: u(3), backgroundColor: 'rgba(255,255,255,0.45)' },
  barFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: u(3), backgroundColor: '#fff' },
  barFillActive: { backgroundColor: C.red },
  knob: { position: 'absolute', top: -u(6), width: u(16), height: u(16), marginLeft: -u(8), borderRadius: u(8), backgroundColor: C.red },
  controls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: u(18) },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  avatarRing: { width: u(56), height: u(56), borderRadius: u(28), borderWidth: u(3), borderColor: 'transparent', marginRight: u(10) },
  avatarRingOn: { borderColor: '#fff' },
  avatar: { width: '100%', height: '100%', borderRadius: u(28) },
  pill: { height: u(48), paddingHorizontal: u(22), borderRadius: u(24), backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center' },
  pillSubscribe: { backgroundColor: '#f1f1f1' },
  pillOn: { backgroundColor: '#fff' },
  pillText: { color: '#fff', fontSize: u(18), fontWeight: '600' },
  roundActive: { backgroundColor: 'rgba(255,255,255,0.4)' },
  related: { position: 'absolute', left: u(64), right: 0, bottom: 0, height: u(420) },
  play: { width: u(64), height: u(64), borderRadius: u(32), backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginHorizontal: u(14) },
  playFocus: { backgroundColor: '#fff' },
  gap: { width: u(18) },
  captions: { position: 'absolute', left: u(120), right: u(120), alignItems: 'center' },
  captionsText: { color: '#fff', fontSize: u(26), lineHeight: u(36), textAlign: 'center', backgroundColor: 'rgba(8,8,8,0.75)', paddingHorizontal: u(8) },
  round: { width: u(48), height: u(48), borderRadius: u(24), backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginHorizontal: u(6) },
  roundFocus: { backgroundColor: '#fff' },
});
