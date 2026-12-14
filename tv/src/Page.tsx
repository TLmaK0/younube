// Any page of YouTube's TV client: rows of cards (Inicio, the topics, a channel), a grid (History, a
// playlist) and Suscripciones' channel list on the left. Loads more rows and cards as you reach the end.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { CardView, ROW_GAP, cardWidth } from './Cards';
import { Icon } from './Icon';
import { toast } from './Toast';
import { C, u } from './ui';
import { Card, Header, more, moreOf, run, Shelf, Surface, Tab } from './youtube';

/** Rows kept loaded below the focused one (#97). */
const AHEAD = 8;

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

  // Suscripciones: each channel in the side list is a page of its own. A reply for a tab that is no
  // longer the current one is dropped (generation), here and in loadMore.
  // Only another tab (or page) starts a new generation: the page arriving doesn't, or the first part
  // asked for ahead was dropped as if it were another tab's (#97).
  const generation = useRef(0);
  useEffect(() => {
    ++generation.current;
  }, [tab, load]);
  useEffect(() => {
    const gen = generation.current;
    const t = page?.tabs[tab];
    setTabPage(null);
    if (!t || tab === 0 || !t.continuation) return;
    const timer = setTimeout(
      () => more(t.continuation!).then(p => gen === generation.current && setTabPage(p), e => gen === generation.current && setError(String(e?.message ?? e))),
      350,
    );
    return () => clearTimeout(timer);
  }, [page, tab]);

  const shown = tabPage ?? page;
  // More rows: on reaching the end of the list and on focusing one of the last rows. A part that brings
  // no rows asks for the next one, and a failed one is tried again: the list doesn't grow then, so
  // FlatList wouldn't ask again and Inicio stayed at its first three rows.
  const loadMore = useCallback(() => {
    const cur = tabPage ?? page;
    if (!cur || loading.current) return;
    const gen = generation.current;
    const set = (merged: Surface) => (tabPage ? setTabPage(merged) : setPage(merged));
    if (cur.next) {
      loading.current = true;
      const step = (base: Surface, next: string, tries: number, empty: number): void => {
        more(next).then(
          m => {
            if (gen !== generation.current) return void (loading.current = false);
            const merged = { ...base, shelves: [...base.shelves, ...m.shelves], next: m.next };
            if (!m.shelves.length && m.next && empty < 3) return step(merged, m.next, 2, empty + 1);
            loading.current = false;
            set(merged);
          },
          () => {
            if (tries > 0 && gen === generation.current) setTimeout(() => step(base, next, tries - 1, empty), 1000);
            else loading.current = false;
          },
        );
      };
      step(cur, cur.next, 2, 0);
      return;
    }
    // A grid (History, a playlist) goes on as more grid rows, down, not sideways in its last row.
    const last = cur.shelves[cur.shelves.length - 1];
    if (last?.grid && last.more) {
      loading.current = true;
      moreOf(last.more).then(
        m => {
          loading.current = false;
          if (gen === generation.current) set({ ...cur, shelves: [...cur.shelves.slice(0, -1), { ...last, items: [...last.items, ...m.items], more: m.more }] });
        },
        () => (loading.current = false),
      );
    }
  }, [page, tabPage]);

  // The same row objects while the shelves don't change: a Row resets its loaded cards on a new one.
  const rows = useMemo(() => (shown ? toRows(shown.shelves) : []), [shown]);
  // Rows ahead of the focus: always AHEAD loaded below it, asked for as soon as a page arrives and as
  // the focus comes down. Asking only at the last rows was too late for quick presses: the focus
  // stopped at the last loaded row until the next part came (#97). A part that brought no rows doesn't
  // ask again on its own (the focus moving does), so an empty continuation can't loop.
  const focused = useRef(0);
  const last = useRef<{ count: number; first?: Shelf }>({ count: 0 });
  useEffect(() => {
    // Grew, or another surface (a Suscripciones channel) came in its place.
    const other = rows[0] !== last.current.first;
    if (other) focused.current = 0;
    const grew = other || rows.length > last.current.count;
    last.current = { count: rows.length, first: rows[0] };
    if (grew && rows.length - focused.current <= AHEAD) loadMore();
  }, [rows, loadMore]);
  return (
    <View style={s.page}>
      {top}
      {error ? <Text style={s.error}>{error}</Text> : null}
      {!shown && !error ? <Skeleton bigFirst={!!bigFirst} /> : null}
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
                    autoFocus={takeFocus && index === 0 && !shown.header?.playVideoId}
                    onOpen={onOpen}
                    onMenu={onMenu}
                    onFocusRow={() => {
                      focusRow(index);
                      focused.current = index;
                      if (index >= rows.length - AHEAD) loadMore();
                    }}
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

/** While a page loads: its rows as grey cards, as YouTube's TV app, softly pulsing. */
function Skeleton({ bigFirst }: { bigFirst: boolean }) {
  const pulse = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <Animated.View style={{ opacity: pulse }}>
      {[0, 1, 2].map(r => {
        const w = bigFirst && r === 0 ? u(480) : u(352);
        return (
          <View key={r} style={{ marginBottom: u(24) }}>
            <View style={[s.ghost, { width: u(200), height: u(20), marginBottom: u(12) }]} />
            <View style={{ flexDirection: 'row' }}>
              {[0, 1, 2, 3].map(i => (
                <View key={i} style={{ width: w, marginRight: ROW_GAP }}>
                  <View style={[s.ghost, { width: w, height: (w * 9) / 16, borderRadius: u(12) }]} />
                  <View style={[s.ghost, { width: w * 0.9, height: u(20), marginTop: u(18) }]} />
                  <View style={[s.ghost, { width: w * 0.55, height: u(16), marginTop: u(10) }]} />
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </Animated.View>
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
    // Its continuation is the page's (loadMore), not its last row's.
    for (let i = 0; i < sh.items.length; i += 3) out.push({ title: i === 0 ? sh.title : '', items: sh.items.slice(i, i + 3) });
  }
  return out;
}

export function Row({ shelf, big, autoFocus, noPreview, onOpen, onMenu, onFocusRow }: { shelf: Shelf; big: boolean; autoFocus: boolean; noPreview?: boolean; onOpen: (c: Card) => void; onMenu?: (c: Card) => void; onFocusRow: () => void }) {
  const [items, setItems] = useState(shelf.items);
  const [next, setNext] = useState(shelf.more);
  const loading = useRef(false);
  const list = useRef<FlatList<Card>>(null);
  useEffect(() => {
    setItems(shelf.items);
    setNext(shelf.more);
  }, [shelf]);
  // Each card's left edge: rows mix widths (a channel or a Short with videos).
  const offsets = useMemo(() => {
    const o: number[] = [];
    let x = 0;
    for (const c of items) {
      o.push(x);
      x += cardWidth(c, big) + ROW_GAP;
    }
    return o;
  }, [items, big]);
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
        getItemLayout={(_d, i) => ({ length: cardWidth(items[i], big) + ROW_GAP, offset: offsets[i] ?? 0, index: i })}
        renderItem={({ item, index }) => (
          <CardView
            c={item}
            big={big}
            noPreview={noPreview}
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

/** A channel's header: picture, name, subscribers… its play button ("Ver en directo") and Suscribirse. */
function ChannelHeader({ h, onPlay }: { h: Header; onPlay?: (id: string) => void }) {
  const [subscribed, setSubscribed] = useState(!!h.channel?.subscribed);
  useEffect(() => setSubscribed(!!h.channel?.subscribed), [h]);
  const toggle = () => {
    const c = h.channel;
    if (!c) return;
    const now = !subscribed;
    setSubscribed(now);
    run(now ? c.subscribe : c.unsubscribe).then(
      () => toast(now ? 'Suscrito a ' + h.title : 'Suscripción cancelada'),
      e => {
        setSubscribed(!now);
        toast('No se pudo: ' + String(e?.message ?? e));
      },
    );
  };
  return (
    <View style={s.header}>
      {h.avatar ? <Image source={{ uri: h.avatar }} style={s.headerPic} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={s.headerTitle}>{h.title}</Text>
        {h.detail ? <Text numberOfLines={1} style={s.sub}>{h.detail}</Text> : null}
        <View style={{ flexDirection: 'row' }}>
          {h.playVideoId ? (
            <Pressable focusable hasTVPreferredFocus onPress={() => onPlay?.(h.playVideoId!)} style={({ focused }) => [s.pill, focused && s.pillOn]}>
              {({ focused }) => <Text style={[s.pillText, focused && { color: '#000' }]}>{h.playLabel ?? 'Reproducir'}</Text>}
            </Pressable>
          ) : null}
          {h.channel ? (
            <Pressable focusable onPress={toggle} style={({ focused }) => [s.pill, h.playVideoId ? { marginLeft: u(12) } : null, !subscribed && s.pillSubscribe, focused && s.pillOn]}>
              {({ focused }) => <Text style={[s.pillText, (!subscribed || focused) && { color: '#000' }]}>{subscribed ? 'Suscrito' : 'Suscribirse'}</Text>}
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1 },
  ghost: { backgroundColor: '#272727', borderRadius: u(6) },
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
  pillSubscribe: { backgroundColor: '#f1f1f1' },
  pillText: { color: '#fff', fontSize: u(18), fontWeight: '600' },
});
