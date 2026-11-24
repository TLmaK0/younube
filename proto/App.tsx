// YouNube on React Native for TV: one codebase for Android TV, Apple TV and webOS (issue #73).
// The rail with the sections; pages opened from them (a channel, a playlist); the player; the login.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Icon } from './src/Icon';
import { videoToPlay } from './src/launch';
import { Login } from './src/Login';
import { Page } from './src/Page';
import { Player } from './src/Player';
import { Rail, SECTIONS } from './src/Rail';
import { Search } from './src/Search';
import { Settings } from './src/Settings';
import { useBack } from './src/tv';
import { C, u } from './src/ui';
import { account as fetchAccount, browse, Card, home, more, signOut, Surface, Video } from './src/youtube';

type Opened = { kind: 'page'; title: string; load: () => Promise<Surface> } | { kind: 'player'; video: Video } | { kind: 'login' };

export default function App() {
  const [section, setSection] = useState('home');
  const [stack, setStack] = useState<Opened[]>([]);
  const [account, setAccount] = useState<{ name: string; photo?: string } | null>(null);
  const [takeFocus, setTakeFocus] = useState(true);
  const [, setRailOpen] = useState(false);

  const refreshAccount = useCallback(() => {
    fetchAccount().then(setAccount, () => setAccount(null));
  }, []);
  useEffect(() => {
    refreshAccount();
    const play = videoToPlay();
    if (play) setStack([{ kind: 'player', video: { kind: 'video', id: play, title: '' } }]);
  }, [refreshAccount]);

  const push = (o: Opened) => {
    setTakeFocus(true);
    setStack(s => [...s, o]);
  };
  const pop = useCallback(() => {
    setTakeFocus(true);
    setStack(s => s.slice(0, -1));
  }, []);

  const open = useCallback((c: Card) => {
    if (c.kind === 'video') push({ kind: 'player', video: c });
    else if (c.kind === 'channel') push({ kind: 'page', title: c.title, load: () => browse(c.id) });
    else push({ kind: 'page', title: c.title, load: () => browse(c.browseId, c.params) });
  }, []);
  const play = useCallback((id: string) => push({ kind: 'player', video: { kind: 'video', id, title: '' } }), []);

  // BACK: closes what was opened; in a section, goes to Inicio; in Inicio, leaves the app.
  useBack(
    useCallback(() => {
      if (stack.length) {
        if (stack[stack.length - 1].kind === 'player') return false; // the player handles its own
        pop();
        return true;
      }
      if (section !== 'home') {
        setTakeFocus(true);
        setSection('home');
        return true;
      }
      BackHandler.exitApp();
      return true;
    }, [stack, section, pop]),
  );

  const loaders = useMemo(() => {
    const out: Record<string, () => Promise<Surface>> = {};
    for (const sct of SECTIONS) if (sct.browseId && sct.key !== 'home') out[sct.key] = () => browse(sct.browseId!);
    out.home = home;
    out.shorts = shorts;
    return out;
  }, []);

  const top = stack[stack.length - 1];
  if (top?.kind === 'player') return <Shell><Player video={top.video} onBack={pop} /></Shell>;
  if (top?.kind === 'login') {
    return (
      <Shell>
        <Login onDone={() => { refreshAccount(); pop(); }} />
      </Shell>
    );
  }

  const current = SECTIONS.find(x => x.key === section)!;
  let content: React.ReactNode;
  if (top?.kind === 'page') {
    content = <Page key={stack.length} load={top.load} takeFocus={takeFocus} onOpen={open} onPlay={play} top={<Text style={s.title}>{top.title}</Text>} />;
  } else if (section === 'search') {
    content = <Search onOpen={open} takeFocus={takeFocus} />;
  } else if (section === 'settings') {
    content = (
      <Settings
        account={account}
        takeFocus={takeFocus}
        onSignIn={() => push({ kind: 'login' })}
        onSignOut={() => signOut().then(() => { setAccount(null); setSection('home'); })}
      />
    );
  } else {
    content = (
      <Page
        key={section + (account?.name ?? '')}
        load={loaders[section]}
        bigFirst={section === 'home'}
        takeFocus={takeFocus}
        onOpen={open}
        onPlay={play}
        top={section === 'home' ? <HomeTop /> : <Text style={s.title}>{current.label}</Text>}
      />
    );
  }
  return (
    <Shell>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <Rail
          current={section}
          account={account}
          onAccount={() => (account ? setSection('settings') : push({ kind: 'login' }))}
          onSection={k => {
            setTakeFocus(false); // passing over the rail: the page loads, the focus stays in the rail
            setStack([]);
            setSection(k);
          }}
          onOpenChange={setRailOpen}
        />
        <View style={s.content}>{content}</View>
      </View>
    </Shell>
  );
}

/** Shorts: the rows of Shorts in the home feed, read on until they come (the Android app's way). */
async function shorts(): Promise<Surface> {
  let page = await home();
  const found = () => page.shelves.filter(sh => /shorts/i.test(sh.title) || sh.items.some(c => c.kind === 'video' && c.short));
  for (let i = 0; i < 6 && !found().length && page.next; i++) {
    const m = await more(page.next);
    page = { ...page, shelves: [...page.shelves, ...m.shelves], next: m.next };
  }
  return { ...page, shelves: found(), next: undefined };
}

function HomeTop() {
  return (
    <View style={s.top}>
      <View style={s.mic}><Icon name="mic" size={u(24)} color="#ccc" /></View>
      <View style={s.search}><Text style={s.searchText}>Buscar</Text></View>
      <View style={{ flex: 1 }} />
      <Text style={s.logo}>YouNube</Text>
    </View>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar hidden />
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  content: { flex: 1, overflow: 'hidden', paddingTop: u(44) },
  title: { color: '#fff', fontSize: u(34), fontWeight: '700', height: u(48), marginBottom: u(22) },
  top: { flexDirection: 'row', alignItems: 'center', height: u(48), marginBottom: u(22), paddingRight: u(72) },
  mic: { width: u(48), height: u(48), borderRadius: u(24), backgroundColor: C.pill, alignItems: 'center', justifyContent: 'center', marginRight: u(12) },
  search: { width: u(420), height: u(48), borderRadius: u(24), backgroundColor: C.pill, justifyContent: 'center', paddingLeft: u(22) },
  searchText: { color: C.sub, fontSize: u(22), fontWeight: '500' },
  logo: { color: '#fff', fontSize: u(30), fontWeight: '700', letterSpacing: -0.5 },
});
