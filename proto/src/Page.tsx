// Any page of YouTube's TV client: rows of cards (Inicio, the topics, a channel), a grid (History, a
// playlist) and Suscripciones' channel list on the left. Loads more rows and cards as you reach the end.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { CardView, ROW_GAP, cardWidth } from './Cards';
import { Icon } from './Icon';
import { C, u } from './ui';
import { Card, Header, more, moreOf, Shelf, Surface, Tab } from './youtube';

export type PageProps = {
  load: () => Promise<Surface>;
  /** Inicio's first row has the big cards. */
  bigFirst?: boolean;
  /** Give the first card the focus when the page arrives (entering it, not passing over it in the rail). */
  takeFocus: boolean;
  onOpen: (c: Card) => void;
  /** A card's long press: its menu. */
  onMenu?: (c: Card) => void;
  onPlay?: (videoId: string) => void;
  top?: React.ReactNode;
};

export function Page({ load, bigFirst, takeFocus, onOpen, onMenu, onPlay, top }: PageProps) {
  const [page, setPage] = useState<Surface | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  const [tabPage, setTabPage] = useState<Surface | null>(null);
  const loading = useRef(false);
  const { list, onLayoutRow, focusRow } = useRowScroll<Shelf>();

  useEffect(() => {
    setPage(null);
    setError(null);
    load().then(setPage, e => setError(String(e?.message ?? e)));
  }, [load]);

  // Suscripciones: each channel in the side list is a page of its own.
  useEffect(() => {
    const t = page?.tabs[tab];
    setTabPage(null);
    if (!t || tab === 0 || !t.continuation) return;
    const timer = setTimeout(() => more(t.continuation!).then(setTabPage, e => setError(String(e?.message ?? e))), 350);
    return () => clearTimeout(timer);
  }, [page, tab]);

  const shown = tabPage ?? page;
  const loadMore = useCallback(() => {
    const cur = tabPage ?? page;
    if (!cur?.next || loading.current) return;
    loading.current = true;
    more(cur.next).then(
      m => {
        const merged = { ...cur, shelves: [...cur.shelves, ...m.shelves], next: m.next };
        tabPage ? setTabPage(merged) : setPage(merged);
        loading.current = false;
      },
      () => (loading.current = false),
    );
  }, [page, tabPage]);

  const rows = shown ? toRows(shown.shelves) : [];
  return (
    <View style={s.page}>
      {top}
      {error ? <Text style={s.error}>{error}</Text> : null}
      {!shown && !error ? <ActivityIndicator color="#fff" size="large" style={{ marginTop: u(120) }} /> : null}
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {page && page.tabs.length ? <Tabs tabs={page.tabs} current={tab} onTab={setTab} /> : null}
        {shown ? (
          <View style={{ flex: 1 }}>
            {shown.header ? <ChannelHeader h={shown.header} onPlay={onPlay} /> : null}
            <FlatList
              focusable={false}
              removeClippedSubviews={false}
              scrollEnabled={false}
              ref={list}
              data={rows}
              keyExtractor={(r, i) => r.title + i}
              showsVerticalScrollIndicator={false}
              onEndReached={loadMore}
              onEndReachedThreshold={1.5}
              ListEmptyComponent={<Text style={s.empty}>No hay nada aquí todavía.</Text>}
              renderItem={({ item, index }) => (
                <View onLayout={e => onLayoutRow(index, e.nativeEvent.layout.height)}>
                  <Row
                    shelf={item}
                    big={!!bigFirst && index === 0}
                    autoFocus={takeFocus && index === 0 && !shown.header}
                    onOpen={onOpen}
                    onMenu={onMenu}
                    onFocusRow={() => focusRow(index)}
                  />
                </View>
              )}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Rows that scroll so the focused row's top is at the list's top, up or down, in one move. Every list
 * keeps its off-screen cards attached (removeClippedSubviews false: Android's focus search can't reach
 * detached ones) and has scrollEnabled false: Android's ScrollView then doesn't scroll on its own to
 * the focused card (a first jump before ours) — only these scrolls move it. Android's own focus
 * scroll only brings the card into view (half a row when going up); this runs after it, to each
 * row's measured place.
 */
export function useRowScroll<T>() {
  const list = useRef<FlatList<T>>(null);
  const heights = useRef<number[]>([]);
  // Each row's height (its layout's y is within its own cell, always 0): a row's top is the sum above it.
  const onLayoutRow = (index: number, height: number) => (heights.current[index] = height);
  const focusRow = (index: number) => {
    let y = 0;
    for (let i = 0; i < index; i++) {
      if (heights.current[i] === undefined) {
        y = -1;
        break;
      }
      y += heights.current[i];
    }
    if (y >= 0) list.current?.scrollToOffset({ offset: y, animated: true });
    else list.current?.scrollToIndex({ index, viewPosition: 0, animated: true });
  };
  return { list, onLayoutRow, focusRow };
}

/** A grid comes as rows of cards: three to a row, as the TV app. */
function toRows(shelves: Shelf[]): Shelf[] {
  const out: Shelf[] = [];
  for (const sh of shelves) {
    if (!sh.grid) {
      out.push(sh);
      continue;
    }
    for (let i = 0; i < sh.items.length; i += 3) out.push({ title: i === 0 ? sh.title : '', items: sh.items.slice(i, i + 3), more: i + 3 >= sh.items.length ? sh.more : undefined });
  }
  return out;
}

export function Row({ shelf, big, autoFocus, onOpen, onMenu, onFocusRow }: { shelf: Shelf; big: boolean; autoFocus: boolean; onOpen: (c: Card) => void; onMenu?: (c: Card) => void; onFocusRow: () => void }) {
  const [items, setItems] = useState(shelf.items);
  const [next, setNext] = useState(shelf.more);
  const loading = useRef(false);
  const list = useRef<FlatList<Card>>(null);
  useEffect(() => {
    setItems(shelf.items);
    setNext(shelf.more);
  }, [shelf]);
  const loadMore = () => {
    if (!next || loading.current) return;
    loading.current = true;
    moreOf(next).then(
      m => {
        setItems(x => [...x, ...m.items]);
        setNext(m.more);
        loading.current = false;
      },
      () => (loading.current = false),
    );
  };
  return (
    <View style={{ marginBottom: u(24) }}>
      {shelf.title ? <Text style={s.rowTitle}>{shelf.title}</Text> : null}
      <FlatList
        focusable={false}
        removeClippedSubviews={false}
        scrollEnabled={false}
        ref={list}
        horizontal
        data={items}
        keyExtractor={(c, i) => (c.kind === 'page' ? c.browseId : c.id) + i}
        showsHorizontalScrollIndicator={false}
        onEndReached={loadMore}
        onEndReachedThreshold={2}
        getItemLayout={(_d, i) => {
          const w = items[0] ? cardWidth(items[0], big) + ROW_GAP : 0;
          return { length: w, offset: w * i, index: i };
        }}
        renderItem={({ item, index }) => (
          <CardView
            c={item}
            big={big}
            autoFocus={autoFocus && index === 0}
            onPress={() => onOpen(item)}
            onLongPress={onMenu ? () => onMenu(item) : undefined}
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

/** Suscripciones' side list: "Todo", then each channel with the blue dot when it has new videos. */
function Tabs({ tabs, current, onTab }: { tabs: Tab[]; current: number; onTab: (i: number) => void }) {
  return (
    <View style={s.tabs}>
      <FlatList
        focusable={false}
        removeClippedSubviews={false}
        scrollEnabled={false}
        data={tabs}
        keyExtractor={(t, i) => t.title + i}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <Pressable focusable onFocus={() => onTab(index)} onPress={() => onTab(index)} style={({ focused }) => [s.tab, (focused || index === current) && s.tabOn, focused && s.tabFocused]}>
            {({ focused }) => (
              <>
                {item.all ? (
                  <View style={s.tabPic}><Icon name="list" size={u(26)} color={focused ? '#000' : '#fff'} /></View>
                ) : (
                  <View>
                    {item.thumb ? <Image source={{ uri: item.thumb }} style={s.tabPic} /> : <View style={s.tabPic} />}
                    {item.fresh ? <View style={s.fresh} /> : null}
                  </View>
                )}
                <Text numberOfLines={1} style={[s.tabText, focused && { color: '#000' }]}>{item.title}</Text>
              </>
            )}
          </Pressable>
        )}
      />
    </View>
  );
}

/** A channel's header: picture, name, subscribers… and its play button ("Ver en directo"). */
function ChannelHeader({ h, onPlay }: { h: Header; onPlay?: (id: string) => void }) {
  return (
    <View style={s.header}>
      {h.avatar ? <Image source={{ uri: h.avatar }} style={s.headerPic} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={s.headerTitle}>{h.title}</Text>
        {h.detail ? <Text numberOfLines={1} style={s.sub}>{h.detail}</Text> : null}
        {h.playVideoId ? (
          <Pressable focusable hasTVPreferredFocus onPress={() => onPlay?.(h.playVideoId!)} style={({ focused }) => [s.pill, focused && s.pillOn]}>
            {({ focused }) => <Text style={[s.pillText, focused && { color: '#000' }]}>{h.playLabel ?? 'Reproducir'}</Text>}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  rowTitle: { color: C.text, fontSize: u(20), fontWeight: '500', marginBottom: u(12) },
  error: { color: '#f88', fontSize: u(18), margin: u(20) },
  empty: { color: C.sub, fontSize: u(20), marginTop: u(40) },
  sub: { color: C.sub, fontSize: u(16), marginTop: u(4) },
  tabs: { width: u(296), marginRight: u(20), borderRightWidth: 1, borderRightColor: '#333', paddingRight: u(16) },
  tab: { flexDirection: 'row', alignItems: 'center', height: u(52), borderRadius: u(10), paddingHorizontal: u(12) },
  tabOn: { backgroundColor: '#272727' },
  tabFocused: { backgroundColor: '#f1f1f1' },
  tabPic: { width: u(36), height: u(36), borderRadius: u(18), backgroundColor: '#333', alignItems: 'center', justifyContent: 'center', marginRight: u(14) },
  fresh: { position: 'absolute', right: u(12), bottom: 0, width: u(10), height: u(10), borderRadius: u(5), backgroundColor: '#3ea6ff', borderWidth: 2, borderColor: C.bg },
  tabText: { color: '#fff', fontSize: u(20), fontWeight: '500', flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: u(28) },
  headerPic: { width: u(112), height: u(112), borderRadius: u(56), marginRight: u(28), backgroundColor: '#333' },
  headerTitle: { color: '#fff', fontSize: u(34), fontWeight: '700' },
  pill: { alignSelf: 'flex-start', marginTop: u(16), paddingHorizontal: u(22), height: u(44), borderRadius: u(22), backgroundColor: '#272727', justifyContent: 'center' },
  pillOn: { backgroundColor: '#fff' },
  pillText: { color: '#fff', fontSize: u(18), fontWeight: '600' },
});
