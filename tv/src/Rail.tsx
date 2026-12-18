// The icon rail, as YouTube's TV app: icons only; with the focus it opens with the account and the
// labels and pushes the page aside; resting on an entry opens its section (issue #73).
import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { FocusGuide } from './tv';
import { C, u } from './ui';
import { t } from './i18n';

export type Section = { key: string; label: string; icon: string; group: 'main' | 'topics' | 'bottom'; browseId?: string };

export const SECTIONS: Section[] = [
  { key: 'search', label: t.search, icon: 'search', group: 'main' },
  { key: 'home', label: t.home, icon: 'home', group: 'main', browseId: 'FEwhat_to_watch' },
  { key: 'shorts', label: t.shorts, icon: 'shorts', group: 'main' },
  { key: 'subscriptions', label: t.subscriptions, icon: 'subscriptions', group: 'main', browseId: 'FEsubscriptions' },
  { key: 'library', label: t.library, icon: 'library', group: 'main', browseId: 'FElibrary' },
  { key: 'gaming', label: t.gaming, icon: 'gaming', group: 'topics', browseId: 'FEtopics_gaming' },
  { key: 'live', label: t.liveTopic, icon: 'live', group: 'topics', browseId: 'FEtopics_live' },
  { key: 'podcasts', label: t.podcasts, icon: 'podcasts', group: 'topics', browseId: 'FEtopics_podcasts' },
  { key: 'music', label: t.music, icon: 'music', group: 'topics', browseId: 'FEtopics_music' },
  { key: 'news', label: t.news, icon: 'news', group: 'topics', browseId: 'FEtopics_news' },
  { key: 'sports', label: t.sports, icon: 'sports', group: 'topics', browseId: 'FEtopics_sports' },
  { key: 'settings', label: t.settings, icon: 'settings', group: 'bottom' },
];

export const RAIL_CLOSED = u(104);

let focusCurrent: (() => void) | null = null;

/** Puts the focus on the rail's current section (BACK in a section, as YouTube's TV app). */
export function focusRail() {
  focusCurrent?.();
}
const RAIL_OPEN = u(340);

export function Rail({
  current,
  account,
  onSection,
  onAccount,
  onOpenChange,
}: {
  current: string;
  account: { name: string; photo?: string } | null;
  /** enter: go into the page (OK) or only show it (resting on the entry). */
  onSection: (key: string, enter: boolean) => void;
  onAccount: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  const [focused, setFocused] = useState<string | null>(null);
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blur = useRef<ReturnType<typeof setTimeout> | null>(null);
  const open = focused !== null;
  useEffect(() => () => { if (rest.current) clearTimeout(rest.current); if (blur.current) clearTimeout(blur.current); }, []);
  const focusedRef = useRef<string | null>(null);
  focusedRef.current = focused;
  const currentRef = useRef<any>(null);
  focusCurrent = () => {
    const r = currentRef.current;
    if (r?.requestTVFocus) r.requestTVFocus(); // Android TV, Apple TV
    else r?.focus?.(); // webOS: the DOM element
  };

  const focus = (key: string) => {
    if (blur.current) clearTimeout(blur.current);
    if (!open) onOpenChange(true);
    focusedRef.current = key;
    setFocused(key);
    if (rest.current) clearTimeout(rest.current);
    // Resting on an entry opens it; passing over it doesn't.
    if (key !== 'account' && key !== current) rest.current = setTimeout(() => onSection(key, false), 450);
  };
  const leave = (key: string) => {
    // tvOS reports the next entry's focus before this one's blur: a blur of an entry that no longer
    // has the focus is not the focus leaving the rail (#76).
    if (focusedRef.current !== key) return;
    // Left the rail before resting long enough: that section doesn't open.
    if (rest.current) clearTimeout(rest.current);
    // Moving between entries blurs one and focuses the next: close only if nothing took the focus.
    if (blur.current) clearTimeout(blur.current);
    blur.current = setTimeout(() => {
      focusedRef.current = null;
      setFocused(null);
      onOpenChange(false);
    }, 60);
  };

  const item = (sct: Section) => (
    <Pressable
      key={sct.key}
      ref={sct.key === current ? currentRef : undefined}
      // @ts-expect-error dataSet is react-native-web's (FocusGuide on webOS)
      dataSet={{ current: sct.key === current ? '1' : '0' }}
      focusable
      onFocus={() => focus(sct.key)}
      onBlur={() => leave(sct.key)}
      onPress={() => onSection(sct.key, true)}
      style={[s.item, open && s.itemOpen, focused === sct.key && s.itemFocused]}>
      <Icon name={sct.icon} size={u(26)} color={focused === sct.key ? '#000' : current === sct.key ? '#fff' : '#ccc'} />
      {open ? <Text style={[s.label, focused === sct.key && { color: '#000' }]}>{sct.label}</Text> : null}
    </Pressable>
  );

  return (
    <FocusGuide to={currentRef} inside={open} style={[s.rail, { width: open ? RAIL_OPEN : RAIL_CLOSED }]}>
      <Pressable focusable onFocus={() => focus('account')} onBlur={() => leave('account')} onPress={onAccount} style={[s.account, open && s.itemOpen, focused === 'account' && s.itemFocused]}>
        {account?.photo ? <Image source={{ uri: account.photo }} style={s.avatar} /> : (
          <View style={[s.avatar, { backgroundColor: '#0f8a9c' }]}>
            <Text style={s.initial}>{account?.name?.[0] ?? ''}</Text>
            {!account ? <Icon name="account" size={u(24)} color="#fff" /> : null}
          </View>
        )}
        {open ? <Text numberOfLines={1} style={[s.label, focused === 'account' && { color: '#000' }]}>{account?.name ?? t.signIn}</Text> : null}
      </Pressable>
      <View style={{ height: u(14) }} />
      {SECTIONS.filter(x => x.group === 'main').map(item)}
      <View style={[s.rule, !open && { opacity: 0 }]} />
      {SECTIONS.filter(x => x.group === 'topics').map(item)}
      <View style={{ flex: 1 }} />
      {SECTIONS.filter(x => x.group === 'bottom').map(item)}
    </FocusGuide>
  );
}

const s = StyleSheet.create({
  rail: { paddingTop: u(44), paddingBottom: u(14), paddingHorizontal: u(22), backgroundColor: C.bg },
  account: { flexDirection: 'row', alignItems: 'center', height: u(48), borderRadius: u(12), paddingHorizontal: u(8) },
  avatar: { width: u(36), height: u(36), borderRadius: u(18), alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initial: { position: 'absolute', color: '#fff', fontSize: u(20), fontWeight: '500' },
  item: { flexDirection: 'row', alignItems: 'center', height: u(46), borderRadius: u(12), paddingHorizontal: u(17) },
  itemOpen: { width: u(296) },
  itemFocused: { backgroundColor: '#f1f1f1' },
  label: { color: '#fff', fontSize: u(21), fontWeight: '500', marginLeft: u(22), flex: 1 },
  rule: { height: 1, backgroundColor: '#3a3a3a', marginVertical: u(8) },
});
