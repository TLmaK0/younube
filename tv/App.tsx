// YouNube on React Native for TV: one codebase for Android TV, Apple TV and webOS (issue #73).
// The rail with the sections; pages opened from them (a channel, a playlist); the player; the login.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Icon } from './src/Icon';
import { videoToPlay } from './src/launch';
import { Login } from './src/Login';
import { Menu, MenuEntry } from './src/Menu';
import { Page } from './src/Page';
import { Player } from './src/Player';
import { focusRail, Rail, SECTIONS } from './src/Rail';
import { Search } from './src/Search';
import { VideoHost } from './src/VideoHost';
import { Settings } from './src/Settings';
import { toast, ToastHost } from './src/Toast';
import { useBack, useLongSelect } from './src/tv';
import { focusedCard, refocusCard } from './src/Cards';
import { C, u } from './src/ui';
import { account as fetchAccount, addToPlaylistVideo, find, browse, Card, commandOf, home, menuFor, more, playlistEditCommand, playlistsFor, run, Shelf, signOut, Surface, Video, watchLaterCommand } from './src/youtube';

type Opened = { kind: 'page'; title: string; load: () => Promise<Surface> } | { kind: 'player'; video: Video } | { kind: 'login' };

export default function App() {
  const [section, setSection] = useState('home');
  const [stack, setStack] = useState<Opened[]>([]);
  const [account, setAccount] = useState<{ name: string; photo?: string } | null>(null);
  const [takeFocus, setTakeFocus] = useState(true);
  const [byVoice, setByVoice] = useState(false); // Buscar opened from Inicio's microphone
  const [railOpen, setRailOpen] = useState(false);
  const [menu, setMenu] = useState<{ title: string; entries: MenuEntry[] } | null>(null);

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
    // A video opened from the player (a related one, "next") takes its place.
    if (c.kind === 'video') setStack(st => [...(st[st.length - 1]?.kind === 'player' ? st.slice(0, -1) : st), { kind: 'player', video: c }]);
    else if (c.kind === 'channel') push({ kind: 'page', title: c.title, load: () => browse(c.id) });
    else push({ kind: 'page', title: c.title, load: () => browse(c.browseId, c.params) });
  }, []);
  const play = useCallback((id: string) => open({ kind: 'video', id, title: '' }), [open]);

  /** "Añadir a lista de reproducción": the account's playlists, ✓ on those that have it (#78). */
  const choosePlaylist = useCallback((videoId: string) => {
    playlistsFor(videoId).then(
      lists => {
        if (!lists.length) return toast('No tienes listas de reproducción');
        setMenu({
          title: 'Guardar en…',
          entries: lists.map(l => ({
            label: (l.has ? '✓ ' : '') + l.title,
            onPress: () =>
              run(playlistEditCommand(l.id, videoId, !l.has)).then(
                () => toast((l.has ? 'Quitado de ' : 'Guardado en ') + l.title),
                e => toast('No se pudo: ' + String(e?.message ?? e)),
              ),
          })),
        });
      },
      e => toast('No se pudo: ' + String(e?.message ?? e)),
    );
  }, []);

  /** Runs a menu entry: opens what it points at, or runs it on the account and says so. */
  const runEntry = useCallback(
    (label: string, endpoint: any, videoId?: string) => {
      // YouTube's own add command, or (signed-in panels carry other shapes) an "Añadir/Guardar … lista"
      // entry that isn't an edit of its own (e.g. "Quitar de la lista de reproducción").
      const target = addToPlaylistVideo(endpoint) ?? (/^(añadir|guardar)\b.*lista de reproducción/i.test(label) && !find(endpoint, 'playlistEditEndpoint') ? videoId ?? null : null);
      if (target) return choosePlaylist(target);
      const c = commandOf(endpoint);
      if ('open' in c) {
        if ('videoId' in c.open) play(c.open.videoId);
        else {
          const { browseId, params } = c.open;
          push({ kind: 'page', title: '', load: () => browse(browseId, params) });
        }
        return;
      }
      run(c.run).then(() => toast(done(label)), e => toast('No se pudo: ' + String(e?.message ?? e)));
    },
    [play, choosePlaylist],
  );
  const cardMenu = useCallback(
    (c: Card) => {
      const first: MenuEntry = { label: c.kind === 'video' ? 'Reproducir' : 'Abrir', onPress: () => open(c) };
      const show = (items: { label: string; endpoint: any }[]) => {
        const entries: MenuEntry[] = [first];
        for (const m of items) if (!/^reproducir$/i.test(m.label)) entries.push({ label: m.label, onPress: () => runEntry(m.label, m.endpoint, c.kind === 'video' ? c.id : undefined) });
        if (c.kind === 'video' && !items.some(m => /más tarde/i.test(m.label))) {
          entries.push({ label: 'Guardar en Ver más tarde', onPress: () => runEntry('Guardar en Ver más tarde', watchLaterCommand(c.id, true)) });
        }
        setMenu({ title: c.title, entries });
      };
      menuFor(c).then(show, () => show(c.menu ?? []));
    },
    [open, runEntry],
  );

  // A long OK: the focused card's menu.
  useLongSelect(() => {
    const c = focusedCard();
    if (!c || menu) return false;
    cardMenu(c);
    return true;
  });

  // BACK: closes what was opened; in a section, goes to Inicio; in Inicio, leaves the app.
  useBack(
    useCallback(() => {
      if (stack.length) {
        if (stack[stack.length - 1].kind === 'player') return false; // the player handles its own
        pop();
        return true;
      }
      // In a section, BACK goes to the rail first (as YouTube's TV app); from the rail, Inicio; then out.
      if (!railOpen) {
        focusRail();
        return true;
      }
      if (section !== 'home') {
        setTakeFocus(true);
        setSection('home');
        return true;
      }
      BackHandler.exitApp();
      return true;
    }, [stack, section, pop, railOpen]),
  );

  const loaders = useMemo(() => {
    const out: Record<string, () => Promise<Surface>> = {};
    for (const sct of SECTIONS) if (sct.browseId && sct.key !== 'home') out[sct.key] = () => browse(sct.browseId!);
    out.home = home;
    out.shorts = shorts;
    return out;
  }, []);

  const top = stack[stack.length - 1];
  if (top?.kind === 'player') {
    return (
      <Shell>
        <Player
          key={top.video.id}
          video={top.video}
          onBack={pop}
          onOpen={open}
          onMenu={cardMenu}
          onChannel={id => push({ kind: 'page', title: '', load: () => browse(id) })}
        />
        {menu ? <Menu title={menu.title} entries={menu.entries} onClose={() => { setMenu(null); refocusCard(); }} /> : null}
      </Shell>
    );
  }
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
    content = <Page key={stack.length} load={top.load} takeFocus={takeFocus} onOpen={open} onMenu={cardMenu} onPlay={play} top={<Text style={s.title}>{top.title}</Text>} />;
  } else if (section === 'search') {
    content = <Search onOpen={open} onMenu={cardMenu} takeFocus={takeFocus} listenFirst={byVoice} onListened={() => setByVoice(false)} />;
  } else if (section === 'settings') {
    content = (
      <Settings
        account={account}
        takeFocus={takeFocus}
        onSignIn={() => push({ kind: 'login' })}
        onSignOut={() => signOut().then(() => { setAccount(null); setSection('home'); })}
      />
    );
  } else if (!account && (section === 'subscriptions' || section === 'library')) {
    content = <SignedOut title={current.label} takeFocus={takeFocus} onSignIn={() => push({ kind: 'login' })} />;
  } else {
    content = (
      <Page
        key={section + (account?.name ?? '')}
        load={loaders[section]}
        bigFirst={section === 'home'}
        takeFocus={takeFocus}
        onOpen={open}
        onMenu={cardMenu}
        onPlay={play}
        top={section === 'home' ? <HomeTop onSearch={voice => { setByVoice(voice); setTakeFocus(true); setSection('search'); }} /> : <Text style={s.title}>{current.label}</Text>}
      />
    );
  }
  return (
    <Shell
      under={
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <Rail
            current={section}
            account={account}
            onAccount={() => {
              if (!account) return push({ kind: 'login' });
              // As any section: whatever page was open goes.
              setTakeFocus(true);
              setStack([]);
              setSection('settings');
            }}
            onSection={(k, enter) => {
              // Resting on an entry: the page loads, the focus stays in the rail. OK: into the page.
              setTakeFocus(enter);
              setStack([]);
              setSection(k);
            }}
            onOpenChange={setRailOpen}
          />
          <View style={s.content}>{content}</View>
        </View>
      }>
      {menu ? <Menu title={menu.title} entries={menu.entries} onClose={() => { setMenu(null); refocusCard(); }} /> : null}
    </Shell>
  );
}

/** Shorts: the rows of Shorts in the home feed, read on until they come (the former Java app's way). */
async function shorts(): Promise<Surface> {
  let page = await home();
  // Rows of Shorts: titled so, or mostly Shorts (a row of videos with one Short in it is not one).
  const isShorts = (sh: Shelf) => /shorts/i.test(sh.title) || sh.items.filter(c => c.kind === 'video' && c.short).length * 2 > sh.items.length;
  const found = () => page.shelves.filter(isShorts);
  for (let i = 0; i < 6 && !found().length && page.next; i++) {
    const m = await more(page.next);
    page = { ...page, shelves: [...page.shelves, ...m.shelves], next: m.next };
  }
  // Shorts that came loose in other rows (signed out there are few Shorts rows): one row of them.
  const shelves = found();
  const loose = page.shelves.filter(sh => !isShorts(sh)).flatMap(sh => sh.items.filter(c => c.kind === 'video' && c.short));
  if (loose.length) shelves.push({ title: shelves.length ? 'Más Shorts' : 'Shorts', items: loose });
  return { ...page, shelves, next: undefined };
}

/** Suscripciones and Mi biblioteca without an account: what they need, and the way to sign in. */
function SignedOut({ title, takeFocus, onSignIn }: { title: string; takeFocus: boolean; onSignIn: () => void }) {
  return (
    <View>
      <Text style={s.title}>{title}</Text>
      <Text style={s.signedOut}>Inicia sesión para ver tus suscripciones, tu historial y tus listas.</Text>
      <Pressable focusable hasTVPreferredFocus={takeFocus} onPress={onSignIn} style={({ focused }) => [s.signIn, focused && s.topOn]}>
        {({ focused }) => <Text style={[s.signInText, focused && { color: '#000' }]}>Iniciar sesión</Text>}
      </Pressable>
    </View>
  );
}

/** Inicio's top: the microphone (Buscar, listening) and the search box (Buscar), UP from the first row. */
function HomeTop({ onSearch }: { onSearch: (voice: boolean) => void }) {
  return (
    <View style={s.top}>
      <Pressable focusable onPress={() => onSearch(true)} style={({ focused }) => [s.mic, focused && s.topOn]}>
        {({ focused }) => <Icon name="mic" size={u(24)} color={focused ? '#000' : '#ccc'} />}
      </Pressable>
      <Pressable focusable onPress={() => onSearch(false)} style={({ focused }) => [s.search, focused && s.topOn]}>
        {({ focused }) => <Text style={[s.searchText, focused && { color: '#000' }]}>Buscar</Text>}
      </Pressable>
      <View style={{ flex: 1 }} />
      <Text style={s.logo}>YouNube</Text>
    </View>
  );
}

/**
 * The screen: the page (under), the one video (VideoHost: a card's preview, the player's video), then
 * what goes over it (the player's controls, menus). The host keeps its place whatever is shown, so a
 * preview growing into the player is the same video.
 */
function Shell({ under, children }: { under?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar hidden />
      <View style={StyleSheet.absoluteFill}>{under}</View>
      <VideoHost />
      {children}
      <ToastHost />
    </View>
  );
}

/** What a done action says, as the former Java app: "Guardado en Ver más tarde"… */
function done(label: string): string {
  if (/^guardar/i.test(label)) return label.replace(/^Guardar/i, 'Guardado');
  if (/^quitar/i.test(label)) return label.replace(/^Quitar/i, 'Quitado');
  if (/no me interesa/i.test(label)) return 'De acuerdo: verás menos vídeos como este';
  if (/no recomendar/i.test(label)) return 'De acuerdo: no te recomendaremos este canal';
  if (/^añadir/i.test(label)) return 'Añadido';
  return 'Hecho';
}

const s = StyleSheet.create({
  content: { flex: 1, overflow: 'hidden', paddingTop: u(44) },
  title: { color: '#fff', fontSize: u(34), fontWeight: '700', height: u(48), marginBottom: u(22) },
  top: { flexDirection: 'row', alignItems: 'center', height: u(48), marginBottom: u(22), paddingRight: u(72) },
  mic: { width: u(48), height: u(48), borderRadius: u(24), backgroundColor: C.pill, alignItems: 'center', justifyContent: 'center', marginRight: u(12) },
  search: { width: u(420), height: u(48), borderRadius: u(24), backgroundColor: C.pill, justifyContent: 'center', paddingLeft: u(22) },
  searchText: { color: C.sub, fontSize: u(22), fontWeight: '500' },
  topOn: { backgroundColor: '#fff' },
  signedOut: { color: C.sub, fontSize: u(22), marginBottom: u(24) },
  signIn: { alignSelf: 'flex-start', height: u(48), paddingHorizontal: u(26), borderRadius: u(24), backgroundColor: C.pill, justifyContent: 'center' },
  signInText: { color: '#fff', fontSize: u(20), fontWeight: '600' },
  logo: { color: '#fff', fontSize: u(30), fontWeight: '700', letterSpacing: -0.5 },
});
