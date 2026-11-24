// Buscar, as YouTube's TV app: an on-screen keyboard, suggestions as you type, and the results as rows
// of the same cards as any page (issue #73).
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { Page } from './Page';
import { C, u } from './ui';
import { Card, search, suggestions } from './youtube';

const KEYS = 'abcdefghijklmnñopqrstuvwxyz1234567890'.split('');

export function Search({ onOpen, onMenu, takeFocus }: { onOpen: (c: Card) => void; onMenu?: (c: Card) => void; takeFocus: boolean }) {
  const [q, setQ] = useState('');
  const [hints, setHints] = useState<string[]>([]);
  const [query, setQuery] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => suggestions(q).then(h => setHints(h.map(String)), () => setHints([])), 250);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(() => search(query ?? ''), [query]);
  if (query) {
    return (
      <Page
        load={load}
        takeFocus
        onOpen={onOpen}
        onMenu={onMenu}
        top={<View style={s.box}><Icon name="search" size={u(24)} color="#ccc" /><Text style={s.boxText}>{query}</Text></View>}
      />
    );
  }

  const key = (k: string, label?: React.ReactNode, wide = 1, first = false) => (
    <Pressable key={k} focusable hasTVPreferredFocus={takeFocus && first} onPress={() => press(k)} style={({ focused }) => [s.key, { width: u(52) * wide + u(8) * (wide - 1) }, focused && s.keyOn]}>
      {({ focused }) => (typeof label === 'string' || !label ? <Text style={[s.keyText, focused && { color: '#000' }]}>{label ?? k}</Text> : label)}
    </Pressable>
  );
  const press = (k: string) => {
    if (k === 'space') setQ(x => x + ' ');
    else if (k === 'back') setQ(x => x.slice(0, -1));
    else if (k === 'clear') setQ('');
    else if (k === 'go') q.trim() && setQuery(q.trim());
    else setQ(x => x + k);
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={s.box}>
        <Icon name="search" size={u(24)} color="#ccc" />
        <Text style={[s.boxText, !q && { color: C.sub }]}>{q || 'Buscar'}</Text>
      </View>
      <View style={{ flexDirection: 'row', flex: 1 }}>
        <View style={s.keyboard}>
          <View style={s.keys}>{KEYS.map((k, i) => key(k, undefined, 1, i === 0))}</View>
          <View style={s.keys}>
            {key('space', 'Espacio', 3)}
            {key('back', <Icon name="backspace" size={u(24)} color="#fff" />, 1)}
            {key('clear', 'Borrar', 2)}
            {key('go', 'Buscar', 3)}
          </View>
        </View>
        <FlatList
          focusable={false}
          style={{ width: u(520) }}
          data={hints}
          keyExtractor={h => h}
          renderItem={({ item }) => (
            <Pressable focusable onPress={() => setQuery(item)} style={({ focused }) => [s.hint, focused && s.hintOn]}>
              {({ focused }) => (
                <>
                  <Icon name="search" size={u(22)} color={focused ? '#000' : '#aaa'} />
                  <Text numberOfLines={1} style={[s.hintText, focused && { color: '#000' }]}>{item}</Text>
                </>
              )}
            </Pressable>
          )}
        />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', height: u(52), width: u(560), borderRadius: u(26), backgroundColor: C.pill, paddingHorizontal: u(20), marginBottom: u(28) },
  boxText: { color: '#fff', fontSize: u(22), marginLeft: u(14) },
  keyboard: { width: u(480), marginRight: u(40) },
  keys: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: u(12) },
  key: { height: u(52), borderRadius: u(10), backgroundColor: '#272727', alignItems: 'center', justifyContent: 'center', margin: u(4) },
  keyOn: { backgroundColor: '#fff' },
  keyText: { color: '#fff', fontSize: u(22), fontWeight: '500' },
  hint: { flexDirection: 'row', alignItems: 'center', height: u(52), borderRadius: u(10), paddingHorizontal: u(16) },
  hintOn: { backgroundColor: '#fff' },
  hintText: { color: '#fff', fontSize: u(21), marginLeft: u(16), width: u(440) },
});
