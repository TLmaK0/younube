// Buscar, as YouTube's TV app (art/reference/youtube-tv-5.30/search.png): the microphone and
// the box on top; the keyboard in the middle — letters in seven columns, delete, &123, then ESPACIO,
// BORRAR, BUSCAR; suggestions on the left as you type; the results as rows below (issue #73).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { findNodeHandle, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { Page } from './Page';
import { focusSoon } from './tv';
import { C, u } from './ui';
import { listen, Listening, voiceAvailable } from './voice';
import { Card, search, suggestions } from './youtube';

const LETTERS = ['ABCDEFG', 'HIJKLMN', 'ÑOPQRST', 'UVWXYZ-'];
const SYMBOLS = ['1234567', '890.,¿?', '!¡@#&()', "'\":;/_+"];

export function Search({ onOpen, onMenu, takeFocus, listenFirst, onListened }: { onOpen: (c: Card) => void; onMenu?: (c: Card) => void; takeFocus: boolean; /** Opened from Inicio's microphone. */ listenFirst?: boolean; onListened?: () => void }) {
  const [q, setQ] = useState('');
  const [hints, setHints] = useState<string[]>([]);
  const [query, setQuery] = useState<string | null>(null);
  const [symbols, setSymbols] = useState(false);
  const firstKey = useRef<any>(null);
  const mic = useRef<any>(null);
  const [micHandle, setMicHandle] = useState<number | null>(null);
  const [firstHandle, setFirstHandle] = useState<number | null>(null);
  const [voice, setVoice] = useState(false);
  // The results' page slides the keyboard away while they have the focus; it comes back with it.
  const showTop = useRef<(() => void) | null>(null);
  const reveal = () => showTop.current?.();
  useEffect(() => {
    voiceAvailable().then(setVoice, () => {});
  }, []);
  // ESPACIO, BORRAR, BUSCAR: told who is beside each (Android's focus search went up to "-" from BORRAR).
  const pills = [useRef<any>(null), useRef<any>(null), useRef<any>(null)];
  const [handles, setHandles] = useState<(number | null)[]>([null, null, null]);
  const measure = () => Platform.OS !== 'web' && setHandles(pills.map(p => (p.current ? findNodeHandle(p.current) : null)));
  useEffect(() => {
    if (takeFocus) focusSoon(firstKey);
  }, [takeFocus]);

  useEffect(() => {
    let alive = true; // a late reply for an earlier text doesn't overwrite the current hints
    const t = setTimeout(() => suggestions(q).then(h => alive && setHints(h.map(String).slice(0, 6)), () => alive && setHints([])), 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q]);

  const load = useCallback(() => search(query ?? ''), [query]);
  const go = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setQ(t);
    setQuery(t);
  };
  // Listening: the microphone turns red and grows with the voice, the box shows the words as they're
  // heard, and when you stop talking it searches them. Pressing the microphone again stops early.
  const hearing = useRef<Listening | null>(null);
  const [heard, setHeard] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const listening = heard !== null;
  const speak = () => {
    if (hearing.current) return hearing.current.stop();
    setHeard('');
    // The focus stays on the microphone while it listens, as YouTube's: coming from Inicio's, or back
    // from the permission dialog, Android would give it to the first thing it finds — the rail, which
    // then opens over the microphone.
    focusSoon(mic);
    const h = listen({ onPartial: setHeard, onLevel: l => setLevel(Math.max(0, Math.min(1, l / 10))), onReady: () => focusSoon(mic) });
    hearing.current = h;
    h.done.then(words => {
      if (hearing.current !== h) return;
      hearing.current = null;
      setHeard(null);
      setLevel(0);
      if (words) go(words);
    });
  };
  useEffect(() => () => hearing.current?.cancel(), []);
  useEffect(() => {
    if (!listenFirst) return;
    onListened?.();
    speak();
  }, [listenFirst]); // eslint-disable-line react-hooks/exhaustive-deps
  const type = (ch: string) => setQ(x => (x + ch).replace(/^ /, ''));

  const rows = symbols ? SYMBOLS : LETTERS;
  const keyboard = (
    <View>
      <View style={s.top}>
        {voice || listening ? (
          <Pressable
            ref={mic}
            focusable
            onPress={speak}
            onFocus={reveal}
            onLayout={() => Platform.OS !== 'web' && setMicHandle(findNodeHandle(mic.current))}
            nextFocusDown={firstHandle ?? undefined}
            style={({ focused }) => [s.mic, focused && s.on, listening && { backgroundColor: '#f00', transform: [{ scale: 1 + level * 0.25 }] }]}>
            {({ focused }) => <Icon name="mic" size={u(26)} color={focused && !listening ? '#000' : '#fff'} />}
          </Pressable>
        ) : null}
        <View style={s.box}>
          {listening ? (
            <Text numberOfLines={1} style={[s.boxText, !heard && { color: C.sub }]}>{heard || 'Habla ahora…'}</Text>
          ) : (
            <Text numberOfLines={1} style={[s.boxText, !q && { color: C.sub }]}>{q ? q.toLowerCase() : 'Buscar'}</Text>
          )}
        </View>
      </View>
      <View style={s.middle}>
        <View style={s.hints}>
          {hints.map(h => (
            <Pressable key={h} focusable onFocus={reveal} onPress={() => go(h)} style={({ focused }) => [s.hint, focused && s.on]}>
              {({ focused }) => (
                <>
                  <Icon name="search" size={u(20)} color={focused ? '#000' : '#aaa'} />
                  <Text numberOfLines={1} style={[s.hintText, focused && { color: '#000' }]}>{h}</Text>
                </>
              )}
            </Pressable>
          ))}
        </View>
        <View>
          {rows.map((row, r) => (
            <View key={row} style={s.row}>
              {row.split('').map((ch, i) => (
                <Key key={ch} onFocus={reveal} label={ch} up={r === 0 ? micHandle : undefined} onLayout={r === 0 && i === 0 ? () => Platform.OS !== 'web' && setFirstHandle(findNodeHandle(firstKey.current)) : undefined} keyRef={r === 0 && i === 0 ? firstKey : undefined} first={takeFocus && !query && r === 0 && i === 0} onPress={() => type(ch.toLowerCase())} />
              ))}
              {r === 0 ? <Key icon="backspace" onFocus={reveal} up={micHandle} onPress={() => setQ(x => x.slice(0, -1))} /> : null}
              {r === 1 ? <Key label={symbols ? 'ABC' : '&123'} onFocus={reveal} small onPress={() => setSymbols(x => !x)} /> : null}
            </View>
          ))}
          <View style={s.row}>
            <Pill onFocus={reveal} pillRef={pills[0]} right={handles[1]} onLayout={measure} label="ESPACIO" onPress={() => type(' ')} />
            <Pill onFocus={reveal} pillRef={pills[1]} left={handles[0]} right={handles[2]} label="BORRAR" onPress={() => setQ('')} />
            <Pill onFocus={reveal} pillRef={pills[2]} left={handles[1]} label="BUSCAR" onPress={() => go(q)} />
          </View>
        </View>
      </View>
    </View>
  );

  if (!query) return keyboard;
  return <Page load={load} takeFocus onOpen={onOpen} onMenu={onMenu} top={keyboard} showTop={showTop} />;
}

function Key({ label, icon, small, first, keyRef, up, onLayout, onFocus, onPress }: { label?: string; icon?: string; small?: boolean; first?: boolean; keyRef?: React.RefObject<any>; up?: number | null; onLayout?: () => void; onFocus?: () => void; onPress: () => void }) {
  return (
    <Pressable ref={keyRef} focusable hasTVPreferredFocus={first} onFocus={onFocus} onPress={onPress} onLayout={onLayout} nextFocusUp={up ?? undefined} style={({ focused }) => [s.key, small && { width: u(64) }, focused && s.on]}>
      {({ focused }) =>
        icon ? (
          <Icon name={icon} size={u(24)} color={focused ? '#000' : '#ccc'} />
        ) : (
          <Text style={[s.keyText, small && { fontSize: u(17), fontWeight: '700' }, focused && { color: '#000' }]}>{label}</Text>
        )
      }
    </Pressable>
  );
}

function Pill({ label, onPress, onFocus, pillRef, left, right, onLayout }: { label: string; onPress: () => void; onFocus?: () => void; pillRef: React.RefObject<any>; left?: number | null; right?: number | null; onLayout?: () => void }) {
  return (
    <Pressable
      ref={pillRef}
      focusable
      onPress={onPress}
      onFocus={onFocus}
      onLayout={onLayout}
      nextFocusLeft={left ?? undefined}
      nextFocusRight={right ?? undefined}
      style={({ focused }) => [s.pill, focused && s.on]}>
      {({ focused }) => <Text style={[s.pillText, focused && { color: '#000' }]}>{label}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', marginBottom: u(14) },
  mic: { width: u(48), height: u(48), borderRadius: u(24), backgroundColor: C.pill, alignItems: 'center', justifyContent: 'center', marginRight: u(12) },
  box: { width: u(656), height: u(48), borderRadius: u(24), backgroundColor: C.pill, justifyContent: 'center', paddingHorizontal: u(22) },
  boxText: { color: '#fff', fontSize: u(22), fontWeight: '500' },
  middle: { flexDirection: 'row', marginBottom: u(18) },
  hints: { width: u(366), marginRight: u(10) },
  hint: { flexDirection: 'row', alignItems: 'center', height: u(42), borderRadius: u(8), paddingHorizontal: u(12) },
  hintText: { color: '#fff', fontSize: u(19), marginLeft: u(12), flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  key: { width: u(44), height: u(44), borderRadius: u(8), alignItems: 'center', justifyContent: 'center' },
  keyText: { color: '#ccc', fontSize: u(22) },
  on: { backgroundColor: '#fff' },
  pill: { height: u(36), paddingHorizontal: u(12), borderRadius: u(6), backgroundColor: '#272727', justifyContent: 'center', marginRight: u(8), marginTop: u(6) },
  pillText: { color: '#ccc', fontSize: u(16), fontWeight: '700' },
});
