// Inicio, as YouTube's TV app: the icon rail, the search box and rows of cards (issue #73 prototype).
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { C, u } from './ui';
import { home, Shelf, Video } from './youtube';

const RAIL = ['search', 'home', 'shorts', 'subscriptions', 'library', 'gaming', 'live', 'podcasts', 'music'];

export function Home({ onPlay, onAccount, signedIn }: { onPlay: (v: Video) => void; onAccount: () => void; signedIn: boolean }) {
  const [shelves, setShelves] = useState<Shelf[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rows = useRef<FlatList<Shelf>>(null);

  useEffect(() => {
    home().then(setShelves, e => setError(String(e?.message ?? e)));
  }, [signedIn]);

  return (
    <View style={s.screen}>
      <View style={s.rail}>
        <Pressable focusable onPress={onAccount} style={({ focused }) => [s.avatar, focused && s.avatarFocus]}>
          <Icon name="account" size={u(24)} color="#fff" />
        </Pressable>
        <View style={{ height: u(52) }} />
        {RAIL.map(name => (
          <View key={name} style={s.railItem}>
            <Icon name={name} size={u(24)} color={name === 'home' ? '#fff' : '#ccc'} />
          </View>
        ))}
        <View style={{ flex: 1 }} />
        <View style={s.railItem}>
          <Icon name="settings" size={u(24)} color="#ccc" />
        </View>
      </View>
      <View style={s.content}>
        <View style={s.top}>
          <View style={s.mic}>
            <Icon name="mic" size={u(24)} color="#ccc" />
          </View>
          <View style={s.search}>
            <Text style={s.searchText}>Buscar</Text>
          </View>
          <View style={{ flex: 1 }} />
          <Text style={s.logo}>YouNube</Text>
        </View>
        {error ? <Text style={s.error}>{error}</Text> : null}
        {!shelves && !error ? <ActivityIndicator color="#fff" size="large" style={{ marginTop: u(120) }} /> : null}
        {shelves ? (
          <FlatList
            ref={rows}
            data={shelves}
            keyExtractor={(sh, i) => sh.title + i}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => (
              <Row
                shelf={item}
                big={index === 0}
                first={index === 0}
                onPlay={onPlay}
                onFocusRow={() => rows.current?.scrollToIndex({ index, viewPosition: 0, animated: true })}
              />
            )}
          />
        ) : null}
      </View>
    </View>
  );
}

function Row({ shelf, big, first, onPlay, onFocusRow }: { shelf: Shelf; big: boolean; first: boolean; onPlay: (v: Video) => void; onFocusRow: () => void }) {
  const list = useRef<FlatList<Video>>(null);
  const w = big ? u(480) : u(352);
  return (
    <View style={{ marginBottom: u(24) }}>
      <Text style={s.rowTitle}>{shelf.title}</Text>
      <FlatList
        ref={list}
        horizontal
        data={shelf.items}
        keyExtractor={(v, i) => v.id + i}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <Card
            v={item}
            w={w}
            autoFocus={first && index === 0}
            onPress={() => onPlay(item)}
            onFocus={() => {
              onFocusRow();
              list.current?.scrollToIndex({ index, viewPosition: 0, animated: true });
            }}
          />
        )}
      />
    </View>
  );
}

function Card({ v, w, autoFocus, onPress, onFocus }: { v: Video; w: number; autoFocus: boolean; onPress: () => void; onFocus: () => void }) {
  const h = Math.round((w * 9) / 16);
  return (
    <Pressable
      focusable
      hasTVPreferredFocus={autoFocus}
      onPress={onPress}
      onFocus={onFocus}
      style={{ width: w, marginRight: u(24) }}>
      {({ focused }) => (
        <>
          <View style={[s.thumbBox, { width: w, height: h }, focused && s.thumbFocus]}>
            {v.thumb ? <Image source={{ uri: v.thumb }} style={s.thumb} /> : null}
            {v.duration ? <Text style={s.duration}>{v.duration}</Text> : null}
            {v.live ? <Text style={[s.duration, s.live]}>EN DIRECTO</Text> : null}
            {v.watched ? <View style={[s.watched, { width: `${v.watched}%` }]} /> : null}
          </View>
          <Text numberOfLines={2} style={[s.title, focused && { color: '#fff' }]}>
            {v.title}
          </Text>
          {v.channel ? <Text numberOfLines={1} style={s.sub}>{v.channel}</Text> : null}
          {v.detail ? <Text numberOfLines={1} style={s.sub}>{v.detail}</Text> : null}
        </>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, flexDirection: 'row', backgroundColor: C.bg },
  rail: { width: u(104), alignItems: 'center', paddingTop: u(50), paddingBottom: u(40) },
  avatar: { width: u(36), height: u(36), borderRadius: u(18), backgroundColor: '#0f8a9c', alignItems: 'center', justifyContent: 'center' },
  avatarFocus: { borderWidth: u(3), borderColor: '#fff' },
  railItem: { height: u(52), justifyContent: 'center' },
  content: { flex: 1, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', height: u(48), marginTop: u(44), marginBottom: u(22), paddingRight: u(72) },
  mic: { width: u(48), height: u(48), borderRadius: u(24), backgroundColor: C.pill, alignItems: 'center', justifyContent: 'center', marginRight: u(12) },
  search: { width: u(420), height: u(48), borderRadius: u(24), backgroundColor: C.pill, justifyContent: 'center', paddingLeft: u(22) },
  searchText: { color: C.sub, fontSize: u(22), fontWeight: '500' },
  logo: { color: '#fff', fontSize: u(30), fontWeight: '700', letterSpacing: -0.5 },
  rowTitle: { color: C.text, fontSize: u(20), fontWeight: '500', marginBottom: u(12) },
  thumbBox: { borderRadius: u(12), overflow: 'hidden', backgroundColor: '#222', borderWidth: u(4), borderColor: 'transparent' },
  thumbFocus: { borderColor: C.focus },
  thumb: { width: '100%', height: '100%' },
  duration: { position: 'absolute', right: u(8), bottom: u(8), color: '#fff', fontSize: u(15), fontWeight: '600', backgroundColor: 'rgba(0,0,0,0.8)', paddingHorizontal: u(5), borderRadius: u(4), overflow: 'hidden' },
  live: { backgroundColor: '#cc0000' },
  watched: { position: 'absolute', left: 0, bottom: 0, height: u(4), backgroundColor: C.red },
  title: { color: '#ddd', fontSize: u(22), fontWeight: '600', marginTop: u(14), lineHeight: u(30) },
  sub: { color: C.sub, fontSize: u(16), marginTop: u(4) },
  error: { color: '#f88', fontSize: u(18), margin: u(20) },
});
