// YouNube's core, the same on every platform (issue #73): YouTube's TV pages read as rows of cards,
// login with a TV code, and the stream to play. Ported from the former Java app's Surface/Cards/Innertube.
import { Innertube, Platform } from 'youtubei.js';
import './net';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { hlsTracks, Tracks } from './audio';
import { Cue, parseVtt } from './captions';

// youtubei.js leaves running YouTube's player script (signature and `n` deciphering) to the platform.
Platform.shim.eval = async (data: { output: string }, env: Record<string, string>) => {
  const p: string[] = [];
  if (env.n) p.push(`n: exportedVars.nFunction(${JSON.stringify(env.n)})`);
  if (env.sig) p.push(`sig: exportedVars.sigFunction(${JSON.stringify(env.sig)})`);
  // eslint-disable-next-line no-new-func
  return new Function(`${data.output}\nreturn { ${p.join(', ')} }`)();
};

/** An entry of a card's menu (its long press): YouTube's label and the command it runs. */
export type MenuItem = { label: string; endpoint: any };
/** A menu YouTube sends on demand (signed in): the panel to ask get_panel for. */
export type MenuPanel = { panelId: string; params: string };

export type Video = {
  kind: 'video';
  menu?: MenuItem[];
  panel?: MenuPanel;
  id: string;
  title: string;
  channel?: string;
  detail?: string;
  thumb?: string;
  duration?: string;
  live?: boolean;
  short?: boolean;
  watched?: number; // % already seen (the red line)
};
export type Channel = { kind: 'channel'; id: string; title: string; thumb?: string; detail?: string; menu?: MenuItem[]; panel?: MenuPanel };
/** A page to open: a playlist, Watch later, History… (Mi biblioteca's tiles). */
export type Playlist = { kind: 'page'; browseId: string; params?: string; title: string; thumb?: string; detail?: string; gradient?: [string, string]; menu?: MenuItem[]; panel?: MenuPanel };
export type Card = Video | Channel | Playlist;
export type Shelf = { title: string; items: Card[]; grid?: boolean; more?: string };
/** Suscripciones' side list: "Todo" and each channel. */
export type Tab = { title: string; thumb?: string; continuation?: string; browseId?: string; params?: string; fresh?: boolean; all?: boolean };
export type Header = { title: string; avatar?: string; banner?: string; detail?: string; playVideoId?: string; playLabel?: string; channel?: Subscription };
export type Surface = { title?: string; header?: Header; shelves: Shelf[]; tabs: Tab[]; next?: string };
export type Stream = { url: string; live: boolean; title: string; channel: string; detail: string; storyboard?: Storyboard } & Tracks;
/** YouTube's storyboard: sheets of small frames (issue #75). */
export type Storyboard =
  | { live: false; url: (sheet: number) => string; w: number; h: number; cols: number; rows: number; count: number; interval: number }
  | { live: true; url: (sheet: number) => string; w: number; h: number; cols: number; rows: number; hls: string };
/** Where a frame is: its sheet's URL, the sheet's size and the frame's place in it. */
export type Frame = { url: string; sheetW: number; sheetH: number; x: number; y: number; w: number; h: number };

const CREDENTIALS = 'younube.credentials';
let yt: Promise<Innertube> | null = null;

/** The one YouTube session, also when several screens ask for it at once. */
export function youtube(): Promise<Innertube> {
  if (!yt) yt = open().catch(e => { yt = null; throw e; });
  return yt;
}

async function open(): Promise<Innertube> {
  // No player script: HLS streams need no deciphering, and analysing YouTube's 2.5 MB player takes
  // minutes on a TV's CPU (seen on the living-room Android TV).
  const it = await Innertube.create({ lang: 'es', location: 'ES', retrieve_player: false });
  it.session.on('update-credentials', ({ credentials }: any) => save(credentials));
  const saved = await AsyncStorage.getItem(CREDENTIALS).catch(() => null);
  if (saved) {
    try {
      await it.session.signIn(JSON.parse(saved));
    } catch (e) {
      await AsyncStorage.removeItem(CREDENTIALS);
    }
  }
  return it;
}

function save(credentials: unknown) {
  AsyncStorage.setItem(CREDENTIALS, JSON.stringify(credentials)).catch(() => {});
}

export async function signedIn(): Promise<boolean> {
  return (await youtube()).session.logged_in;
}

/**
 * Login with a TV code: `onCode` gets the code to type at google.com/device. Resolves when signed in;
 * the returned cancel stops listening (the session's own polling ends with its code's expiry).
 */
export function signIn(onCode: (code: string, url: string) => void): { done: Promise<void>; cancel: () => void } {
  let cancelled = false;
  const pending = (d: any) => !cancelled && onCode(d.user_code, d.verification_url);
  const auth = ({ credentials }: any) => save(credentials);
  let session: any = null;
  const done = youtube().then(async it => {
    session = it.session;
    session.on('auth-pending', pending);
    session.on('auth', auth);
    await session.signIn();
    if (cancelled) throw new Error('cancelled');
  });
  const cancel = () => {
    cancelled = true;
    session?.off('auth-pending', pending);
    session?.off('auth', auth);
  };
  done.finally(cancel).catch(() => {});
  return { done, cancel };
}

/** The signed-in account's name and picture (the rail's first entry). */
export async function account(): Promise<{ name: string; photo?: string } | null> {
  const it = await youtube();
  if (!it.session.logged_in) return null;
  const r: any = await it.actions.execute('/account/accounts_list', { client: 'TV', parse: false });
  const all: any[] = [];
  collect(r.data ?? r, 'accountItem', all);
  const a = all.find(x => x.isSelected) ?? all[0];
  return a ? { name: text(a.accountName) ?? '', photo: thumb(a.accountPhoto, 88) } : null;
}

export async function signOut(): Promise<void> {
  const it = await youtube();
  await it.session.signOut().catch(() => {});
  await AsyncStorage.removeItem(CREDENTIALS);
  yt = null;
}

/** Search, as the TV app: its results are the same tiles as any page. */
export async function search(query: string): Promise<Surface> {
  const it = await youtube();
  const r: any = await it.actions.execute('/search', { query, client: 'TV', parse: false });
  return parse(r.data ?? r);
}

/**
 * Suggestions as you type, from YouTube's suggest service asked for UTF-8 (oe=utf-8): youtubei.js's
 * call gets Latin-1, which React Native reads as UTF-8 ("mar\uFFFDa" for "maría").
 */
export async function suggestions(query: string): Promise<string[]> {
  if (!query.trim()) return [];
  const url = 'https://suggestqueries-clients6.youtube.com/complete/search?client=youtube&ds=yt&hl=es&gl=es&oe=utf-8&q=' + encodeURIComponent(query);
  const body = await (await Platform.shim.fetch(url)).text();
  const json = body.slice(body.indexOf('(') + 1, body.lastIndexOf(')'));
  const list: any[] = JSON.parse(json)[1] ?? [];
  return list.map(x => String(x[0])).slice(0, 8);
}

// ---- pages of YouTube's TV client (the former Java app's Surface/Cards)

/** Inicio: the account's home when signed in; signed out (the TV home is empty) the live and news topics. */
export async function home(): Promise<Surface> {
  const s = await browse('FEwhat_to_watch');
  if (s.shelves.length) return s;
  const live = await browse('FEtopics_live');
  const news = await browse('FEtopics_news');
  return { ...live, shelves: [...live.shelves, ...news.shelves] };
}

export async function browse(browseId: string, params?: string): Promise<Surface> {
  const it = await youtube();
  const body: any = { browseId, client: 'TV', parse: false };
  if (params) body.params = params;
  const r: any = await it.actions.execute('/browse', body);
  return parse(r.data ?? r);
}

/** The next part of a page, or a Suscripciones channel (its tab's continuation). */
export async function more(continuation: string): Promise<Surface> {
  const it = await youtube();
  const r: any = await it.actions.execute('/browse', { continuation, client: 'TV', parse: false });
  return parse(r.data ?? r);
}

/** More cards for one row or grid. */
export async function moreOf(continuation: string): Promise<Shelf> {
  const it = await youtube();
  const r: any = await it.actions.execute('/browse', { continuation, client: 'TV', parse: false });
  const c = (r.data ?? r).continuationContents ?? {};
  const out: Shelf = { title: '', items: [] };
  for (const k of ['horizontalListContinuation', 'gridContinuation', 'playlistVideoListContinuation']) {
    const l = c[k];
    if (!l) continue;
    out.items.push(...tiles(l.items ?? l.contents));
    out.more = cont(l.continuations);
  }
  return out;
}

export function parse(r: any): Surface {
  const out: Surface = { shelves: [], tabs: [] };
  const nav = find(r, 'tvSecondaryNavRenderer');
  if (nav) tabs(nav, out);
  const h = find(r, 'channelHeaderRenderer');
  if (h) out.header = header(h);
  out.title ??= text(find(r, 'tvSurfaceHeaderRenderer')?.title) ?? text(find(r, 'entityMetadataRenderer')?.title) ?? undefined;
  const list = find(r, 'sectionListRenderer') ?? find(r, 'sectionListContinuation');
  if (list) {
    for (const section of list.contents ?? []) {
      const shelf = section.shelfRenderer;
      const l = shelf?.content?.horizontalListRenderer ?? shelf?.content?.gridRenderer;
      if (!l) continue;
      const items = tiles(l.items);
      if (items.length) out.shelves.push({ title: shelfTitle(shelf), items, more: cont(l.continuations) });
    }
    out.next = cont(list.continuations);
  }
  for (const k of ['gridRenderer', 'playlistVideoListRenderer', 'gridContinuation', 'playlistVideoListContinuation']) {
    if (out.shelves.length) break;
    const g = find(r, k);
    if (!g) continue;
    const items = tiles(g.items ?? g.contents);
    if (items.length) out.shelves.push({ title: '', items, grid: true, more: cont(g.continuations) });
  }
  return out;
}

function tabs(nav: any, out: Surface) {
  out.title = text(nav.title) ?? undefined;
  const all: any[] = [];
  collect(nav.sections, 'tabRenderer', all);
  for (const t of all) {
    const browse = find(t.endpoint, 'browseEndpoint');
    out.tabs.push({
      title: typeof t.title === 'string' ? t.title : text(t.title) ?? '',
      thumb: thumb(t.thumbnail, 88),
      browseId: browse?.browseId,
      params: browse?.params,
      continuation: find(t.content, 'reloadContinuationData')?.continuation,
      fresh: t.presentationStyle?.style === 'NEW_CONTENT',
      all: !!t.icon,
    });
  }
}

/** A channel's subscribe button: whether the account is subscribed, and the commands to change it. */
export type Subscription = { subscribed: boolean; subscribe: any; unsubscribe: any };

export function subscriptionOf(sub: any): Subscription | undefined {
  if (!sub?.channelId && !find(sub, 'subscribeEndpoint')) return undefined;
  const channelIds = [sub.channelId ?? find(sub, 'subscribeEndpoint')?.channelIds?.[0]];
  // The button's own commands (the signed-in one of an authDeterminedCommand), else the plain channel id.
  const on = find(sub.onSubscribeEndpoints ?? find(sub.serviceEndpoints, 'authenticatedCommand') ?? sub.serviceEndpoints, 'subscribeEndpoint');
  const off = find(sub.onUnsubscribeEndpoints ?? sub.serviceEndpoints, 'unsubscribeEndpoint');
  return {
    subscribed: !!sub.subscribed,
    subscribe: { subscribeEndpoint: on ?? { channelIds } },
    unsubscribe: { unsubscribeEndpoint: off ?? { channelIds } },
  };
}

function header(h: any): Header {
  const lines: any[] = [];
  collect(h, 'lineItemRenderer', lines);
  const out: Header = {
    title: text(h.title) ?? '',
    avatar: thumb(h.avatar ?? find(h, 'avatar'), 176),
    banner: thumb(h.banner, 360),
    detail: lines.map(l => text(l.text)).filter(t => t && t !== '•').join(' • ') || undefined,
    channel: subscriptionOf(find(h, 'subscribeButtonRenderer')),
  };
  const buttons: any[] = [];
  collect(h, 'buttonRenderer', buttons);
  for (const b of buttons) {
    const w = find(b, 'watchEndpoint');
    if (w?.videoId && !out.playVideoId) {
      out.playVideoId = w.videoId; // "Ver en directo", "Reproducir mix"…
      out.playLabel = text(b.text) ?? undefined;
    }
  }
  return out;
}

function shelfTitle(shelf: any): string {
  const h = shelf.headerRenderer?.shelfHeaderRenderer;
  return text(h?.title) ?? text(h?.avatarLockup?.avatarLockupRenderer?.title) ?? '';
}

function cont(c: any[] | undefined): string | undefined {
  const x = c?.[0];
  return (x?.nextContinuationData ?? x?.reloadContinuationData)?.continuation;
}

function tiles(items: any[] | undefined): Card[] {
  const out: Card[] = [];
  for (const i of items ?? []) {
    // tileRenderer on pages, lockupViewModel in search results; adSlotRenderer and the rest are not cards.
    const c = i.tileRenderer ? card(i.tileRenderer) : i.lockupViewModel ? lockup(i.lockupViewModel) : null;
    if (c) out.push(c);
  }
  return out;
}

function card(tile: any): Card | null {
  const type: string = tile.contentType ?? '';
  const header = find(tile.header, 'tileHeaderRenderer');
  const meta = find(tile.metadata, 'tileMetadataRenderer') ?? find(header?.thumbnailOverlays, 'tileMetadataRenderer');
  const title = text(meta?.title) ?? '';
  const lines: string[] = (meta?.lines ?? []).map((l: any) =>
    (l.lineRenderer?.items ?? [])
      .map((x: any) => x.lineItemRenderer)
      .filter((x: any) => x && !x.badge)
      .map((x: any) => text(x.text))
      .filter((t: string | null) => t)
      .join(' ')
      .replace(/\u00a0/g, ' '),
  ).filter(Boolean);
  const picture = thumb(header?.thumbnail, 360);
  const select = tile.onSelectCommand;
  const watch = find(select, 'watchEndpoint');
  const reel = find(select, 'reelWatchEndpoint');
  const browse = find(select, 'browseEndpoint');

  const menu = menuOf(tile.onLongPressCommand);
  const panel = panelOf(tile.onLongPressCommand);
  const toChannel = browse?.browseId?.startsWith('UC');
  if (!watch && (toChannel || (!browse && type === 'TILE_CONTENT_TYPE_CHANNEL'))) {
    return { kind: 'channel', id: browse?.browseId ?? tile.contentId, title, thumb: picture, detail: lines[0], menu, panel };
  }
  const id = watch?.videoId ?? reel?.videoId ?? (type === 'TILE_CONTENT_TYPE_VIDEO' || type === 'TILE_CONTENT_TYPE_SHORTS' ? tile.contentId : null);
  if (!id && browse) {
    const colors = (header?.backgroundGradient ?? '').match(/#[0-9A-Fa-f]{6}/g);
    return { kind: 'page', browseId: browse.browseId, params: browse.params, title, thumb: picture, detail: lines.join(' · '), gradient: colors?.length >= 2 ? [colors[0], colors[1]] : undefined, menu, panel };
  }
  if (!id) return null;
  const v: Video = { kind: 'video', id, title, thumb: picture, channel: lines[0], detail: lines[1], menu, panel };
  v.short = !!reel || type === 'TILE_CONTENT_TYPE_SHORTS';
  for (const o of header?.thumbnailOverlays ?? []) {
    const time = o.thumbnailOverlayTimeStatusRenderer;
    if (time) {
      const t = text(time.text);
      if (time.style === 'LIVE' || /DIRECTO/i.test(t ?? '')) v.live = true;
      else if (t) v.duration = t;
    }
    if (o.thumbnailOverlayResumePlaybackRenderer) v.watched = o.thumbnailOverlayResumePlaybackRenderer.percentDurationWatched;
  }
  return v;
}

/** A card's menu, in YouTube's order: its menuServiceItemRenderer / menuNavigationItemRenderer entries. */
function menuOf(command: any): MenuItem[] {
  const out: MenuItem[] = [];
  const list = find(command, 'menuRenderer')?.items;
  const items: any[] = [];
  if (list) for (const e of list) { const it = e.menuServiceItemRenderer ?? e.menuNavigationItemRenderer; if (it) items.push(it); }
  else { collect(command, 'menuServiceItemRenderer', items); collect(command, 'menuNavigationItemRenderer', items); }
  for (const it of items) {
    const label = text(it.text);
    const endpoint = it.serviceEndpoint ?? it.navigationEndpoint;
    if (label && endpoint) out.push({ label, endpoint });
  }
  return out;
}

function panelOf(command: any): MenuPanel | undefined {
  const e = find(command, 'showEngagementPanelEndpoint');
  const params = e?.globalConfiguration?.params;
  return params ? { panelId: e.identifier?.tag ?? 'PAcontext_menu', params } : undefined;
}

/** A card's menu: the one it carries, or (signed in) the panel YouTube sends when asked. */
export async function menuFor(c: Card): Promise<MenuItem[]> {
  if (c.menu?.length || !c.panel) return c.menu ?? [];
  const it = await youtube();
  const r: any = await it.actions.execute('/get_panel', { panelId: c.panel.panelId, params: c.panel.params, client: 'TV', parse: false });
  const items: any[] = [];
  collect(r.data ?? r, 'listItemViewModel', items);
  const out: MenuItem[] = [];
  for (const i of items) {
    const label = i.title?.content;
    let cmd = i.rendererContext?.commandContext?.onTap?.innertubeCommand;
    // A command list: close the panel, then the real one.
    const list = cmd?.commandExecutorCommand?.commands;
    if (list) cmd = list.find((x: any) => !x.signalServiceEndpoint) ?? list[list.length - 1];
    if (label && cmd) out.push({ label, endpoint: cmd });
  }
  return out;
}

/** The newer lockup (TV search results): the same card from different fields. */
function lockup(l: any): Card | null {
  const meta = l.metadata?.lockupMetadataViewModel;
  const title: string = meta?.title?.content ?? '';
  const rows: string[] = (meta?.metadata?.contentMetadataViewModel?.metadataRows ?? [])
    .map((r: any) => (r.metadataParts ?? []).map((p: any) => p.text?.content).filter(Boolean).join(' • '))
    .filter(Boolean);
  const sources: any[] = find(l.contentImage, 'image')?.sources ?? [];
  const best: string | undefined = sources.length ? sources.reduce((a, b) => (Math.abs((b.height ?? 0) - 360) < Math.abs((a.height ?? 0) - 360) ? b : a)).url : undefined;
  const picture = best?.startsWith('//') ? 'https:' + best : best; // channel pictures come as //yt3…
  const cmd = l.rendererContext?.commandContext?.onTap?.innertubeCommand ?? {};
  const type: string = l.contentType ?? '';
  if (type === 'LOCKUP_CONTENT_TYPE_CHANNEL') return { kind: 'channel', id: cmd.browseEndpoint?.browseId ?? l.contentId, title, thumb: picture, detail: rows[1] ?? rows[0] };
  if (cmd.browseEndpoint && !cmd.watchEndpoint) return { kind: 'page', browseId: cmd.browseEndpoint.browseId, params: cmd.browseEndpoint.params, title, thumb: picture, detail: rows.join(' · ') };
  const id = cmd.watchEndpoint?.videoId ?? cmd.reelWatchEndpoint?.videoId ?? l.contentId;
  if (!id) return null;
  const badges: string[] = [];
  collect(l.contentImage, 'thumbnailBadgeViewModel', badges);
  const badge: any = badges[0];
  const v: Video = { kind: 'video', id, title, thumb: picture, channel: rows[0], detail: rows[1] };
  v.short = type === 'LOCKUP_CONTENT_TYPE_SHORTS' || !!cmd.reelWatchEndpoint || /SHORTS/.test(JSON.stringify(l.contentImage?.thumbnailViewModel?.styling ?? ''));
  if (badge?.badgeStyle?.includes('LIVE') || /DIRECTO|LIVE/i.test(badge?.text ?? '')) v.live = true;
  else if (badge?.text) v.duration = badge.text;
  return v;
}

// ---- the stream: HLS, the one format ExoPlayer, AVPlayer and webOS all play

/**
 * YouTube's Apple Vision Pro client, as NewPipe does: HLS for every video and live stream, up to 4K,
 * with no extra token. The iOS client gives HLS for few videos; the others' separate tracks (and the
 * iOS ones) answer 403 beyond about a minute ahead without a PO token (checked 2026-11-24).
 */
const VISIONOS = {
  clientName: 'VISIONOS',
  clientVersion: '1.04',
  deviceMake: 'Apple',
  deviceModel: 'RealityDevice17,1',
  osName: 'visionOS',
  osVersion: '26.6.0.23O770',
};
const VISIONOS_UA = 'com.google.visionos.youtube/1.04 (RealityDevice17,1; U; CPU visionOS 26_6_0 like Mac OS X; es_ES)';

/**
 * A visitor id YouTube issued. One made up on the device (youtubei.js's fallback when YouTube's own
 * doesn't come at start) gets "Inicia sesión para confirmar que no eres un bot" for almost every video
 * (seen 2026-12-15); a new issued one plays them.
 */
let issued: Promise<string> | null = null;
function visitor(renew = false): Promise<string> {
  if (!issued || renew)
    issued = Platform.shim
      .fetch('https://www.youtube.com/youtubei/v1/visitor_id?prettyPrint=false', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: '2.20251201.00.00', hl: 'es', gl: 'ES' } } }),
      })
      .then(r => r.json())
      .then((j: any) => {
        const v = j?.responseContext?.visitorData;
        if (!v) throw new Error('no visitor id');
        return v as string;
      })
      .catch(e => {
        issued = null;
        throw e;
      });
  return issued;
}

export async function stream(id: string): Promise<Stream> {
  let r = await player(id, await visitor().catch(async () => (await youtube()).session.context.client.visitorData));
  if (r.playabilityStatus?.status === 'LOGIN_REQUIRED') r = await player(id, await visitor(true).catch(() => ''));
  return fromPlayer(r);
}

async function player(id: string, visitorData: string | undefined): Promise<any> {
  const res = await Platform.shim.fetch('https://youtubei.googleapis.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: {
      'User-Agent': VISIONOS_UA,
      'Content-Type': 'application/json',
      'X-Goog-Visitor-Id': visitorData ?? '',
      'X-YouTube-Client-Name': '101',
      'X-YouTube-Client-Version': VISIONOS.clientVersion,
    },
    body: JSON.stringify({
      context: { client: { ...VISIONOS, hl: 'es', gl: 'ES', visitorData } },
      videoId: id,
      contentCheckOk: true,
      racyCheckOk: true,
    }),
  });
  return res.json();
}

async function fromPlayer(r: any): Promise<Stream> {
  const url = r.streamingData?.hlsManifestUrl;
  if (!url) throw new Error(r.playabilityStatus?.reason || 'Este vídeo no se puede reproducir');
  const d = r.videoDetails ?? {};
  const views = Number(d.viewCount);
  // The languages and captions are only in the master playlist; without it the video still plays.
  const master = await Platform.shim.fetch(url).then(m => m.text(), () => '');
  return {
    storyboard: storyboard(r.storyboards, url, Number(d.lengthSeconds) || 0),
    url,
    ...hlsTracks(master, r),
    live: !!d.isLive,
    title: d.title ?? '',
    channel: d.author ?? '',
    detail: d.viewCount != null && Number.isFinite(views) && !d.isLive ? `${views.toLocaleString('es-ES')} visualizaciones` : '',
  };
}

/** A caption track's cues (#93), from YouTube's WebVTT (`CaptionTrack.url`). */
export async function captionCues(url: string): Promise<Cue[]> {
  const r = await Platform.shim.fetch(url);
  if (!r.ok) throw new Error(`Subtítulos: ${r.status}`);
  return parseVtt(await r.text());
}

// ---- the account's actions (the former Java app's Actions)

/** What a command does in the app: open something, or run on the account. */
export type Command = { open: { videoId: string } } | { open: { browseId: string; params?: string } } | { run: any };

export function commandOf(e: any): Command {
  const watch = e?.watchEndpoint ?? e?.reelWatchEndpoint;
  if (watch?.videoId) return { open: { videoId: watch.videoId } };
  if (e?.browseEndpoint?.browseId) return { open: { browseId: e.browseEndpoint.browseId, params: e.browseEndpoint.params } };
  return { run: e };
}

/** Runs an account command: Watch later, playlists, likes, "not interested", subscriptions, bell. */
export async function run(e: any): Promise<void> {
  const it = await youtube();
  const call = async (path: string, body: any) => {
    try {
      const r: any = await it.actions.execute(path, { ...body, client: 'TV', parse: false });
      const d = r.data ?? r;
      if (d.status && d.status !== 'STATUS_SUCCEEDED') throw new Error(d.status);
      return d;
    } catch (err: any) {
      console.warn('run', path, JSON.stringify(body), String(err?.message ?? err), JSON.stringify(err?.info ?? '').slice(0, 500));
      throw err;
    }
  };
  if (e.playlistEditEndpoint) {
    const p = e.playlistEditEndpoint;
    await call('/browse/edit_playlist', { playlistId: p.playlistId, actions: p.actions, ...(p.params ? { params: p.params } : {}) });
  } else if (e.likeEndpoint) {
    const l = e.likeEndpoint;
    await call(l.status === 'LIKE' ? '/like/like' : l.status === 'DISLIKE' ? '/like/dislike' : '/like/removelike', { target: l.target });
  } else if (e.feedbackEndpoint) {
    await call('/feedback', { feedbackTokens: [e.feedbackEndpoint.feedbackToken] });
  } else if (e.subscribeEndpoint || e.unsubscribeEndpoint) {
    const sub = e.subscribeEndpoint ?? e.unsubscribeEndpoint;
    await call(e.subscribeEndpoint ? '/subscription/subscribe' : '/subscription/unsubscribe', { channelIds: sub.channelIds, ...(sub.params ? { params: sub.params } : {}) });
  } else if (e.modifyChannelNotificationPreferenceEndpoint) {
    await call('/notification/modify_channel_preference', { params: e.modifyChannelNotificationPreferenceEndpoint.params });
  } else {
    throw new Error('Esta acción aún no está en YouNube');
  }
}

// ---- add to playlist (#78, the former Java app's Actions.addToPlaylist)

export type PlaylistOption = { id: string; title: string; has: boolean };

/** The video a menu command's "add to playlist" is about, or null when it isn't one. */
export function addToPlaylistVideo(e: any): string | null {
  const a = find(e, 'addToPlaylistServiceEndpoint') ?? find(e, 'addToPlaylistEndpoint') ?? (e?.addToPlaylistServiceEndpoint || e?.addToPlaylistEndpoint);
  if (!a) return null;
  return a.videoId ?? a.videoIds?.[0] ?? null;
}

/** The account's playlists, as YouTube lists them for this video (has: it is in it already). */
export async function playlistsFor(videoId: string): Promise<PlaylistOption[]> {
  const it = await youtube();
  const r: any = await it.actions.execute('/playlist/get_add_to_playlist', { videoIds: [videoId], excludeWatchLater: false, client: 'TV', parse: false });
  const options: any[] = [];
  collect(r.data ?? r, 'playlistAddToOptionRenderer', options);
  return options.map(o => ({ id: o.playlistId, title: text(o.title) ?? '', has: o.containsSelectedVideos === 'ALL' }));
}

export function playlistEditCommand(playlistId: string, videoId: string, add: boolean) {
  return {
    playlistEditEndpoint: {
      playlistId,
      actions: [add ? { addedVideoId: videoId, action: 'ACTION_ADD_VIDEO' } : { removedVideoId: videoId, action: 'ACTION_REMOVE_VIDEO_BY_VIDEO_ID' }],
    },
  };
}

export function likeCommand(videoId: string, status: 'LIKE' | 'DISLIKE' | 'INDIFFERENT') {
  return { likeEndpoint: { status, target: { videoId } } };
}

export function watchLaterCommand(videoId: string, add: boolean) {
  return {
    playlistEditEndpoint: {
      playlistId: 'WL',
      actions: [add ? { addedVideoId: videoId, action: 'ACTION_ADD_VIDEO' } : { removedVideoId: videoId, action: 'ACTION_REMOVE_VIDEO_BY_VIDEO_ID' }],
    },
  };
}

/** What the TV client knows around a video: its channel, the account's state on it, related rows. */
export type Watch = {
  channel?: string;
  channelId?: string;
  avatar?: string;
  subscribers?: string;
  subscribed?: boolean;
  subscribe?: any;
  unsubscribe?: any;
  likeStatus: string;
  related: Shelf[];
};

export async function watch(videoId: string): Promise<Watch> {
  const it = await youtube();
  const raw: any = await it.actions.execute('/next', { videoId, client: 'TV', parse: false });
  const r = raw.data ?? raw;
  const owner = find(r, 'videoOwnerRenderer');
  const sub = find(r, 'subscribeButtonRenderer');
  const out: Watch = {
    channel: text(owner?.title) ?? undefined,
    channelId: find(owner?.navigationEndpoint, 'browseEndpoint')?.browseId,
    avatar: thumb(owner?.thumbnail, 88),
    subscribers: text(owner?.subscriberCountText) ?? undefined,
    ...subscriptionOf(sub),
    likeStatus: find(r, 'likeButtonRenderer')?.likeStatus ?? 'INDIFFERENT',
    related: parse(r).shelves,
  };
  return out;
}

// ---- the storyboard (issue #75, as the former Java app's #68)

function storyboard(sb: any, hls: string, seconds: number): Storyboard | undefined {
  const live = sb?.playerLiveStoryboardSpecRenderer?.spec as string | undefined;
  if (live) {
    // template#w#h#cols#rows: a sheet M<n> for every cols*rows HLS segments.
    const [template, w, h, cols, rows] = live.split('#');
    return { live: true, url: n => template.replace('$M', String(n)), w: +w, h: +h, cols: +cols, rows: +rows, hls };
  }
  const spec = sb?.playerStoryboardSpecRenderer?.spec as string | undefined;
  if (!spec) return undefined;
  // base|level0|level1|…, each w#h#count#cols#rows#intervalMs#name#sigh; the last level is the largest.
  const [base, ...levels] = spec.split('|');
  const L = levels.length - 1;
  const [w, h, count, cols, rows, interval, name, sigh] = levels[L].split('#');
  const n = +count;
  return {
    live: false,
    url: sheet => base.replace('$L', String(L)).replace('$N', name.replace('$M', String(sheet))) + (sigh ? '&sigh=' + sigh : ''),
    w: +w, h: +h, cols: +cols, rows: +rows, count: n,
    interval: +interval > 0 ? +interval / 1000 : seconds / Math.max(1, n),
  };
}

const hlsWindows = new Map<string, Promise<{ first: number; segment: number; at: number }>>();

/** The live window's first HLS segment number and segment length, from the media playlist. */
function liveWindow(master: string) {
  let p = hlsWindows.get(master);
  if (!p) {
    p = (async () => {
      const m = await (await Platform.shim.fetch(master)).text();
      const variant = m.split('\n').find(l => l.startsWith('http'))!;
      const v = await (await Platform.shim.fetch(variant)).text();
      const first = Number(/#EXT-X-MEDIA-SEQUENCE:(\d+)/.exec(v)?.[1] ?? 0);
      const segment = Number(/#EXT-X-TARGETDURATION:(\d+)/.exec(v)?.[1] ?? 5);
      return { first, segment, at: Date.now() };
    })();
    hlsWindows.set(master, p);
    setTimeout(() => hlsWindows.delete(master), 20000); // the window moves on
  }
  return p;
}

/** The frame at `t` seconds (for a live stream, `t` within the window the player has). */
export async function frameAt(sb: Storyboard, t: number): Promise<Frame | null> {
  const per = sb.cols * sb.rows;
  let index: number;
  if (sb.live) {
    const win = await liveWindow(sb.hls);
    index = win.first + Math.floor(Math.max(0, t) / win.segment);
  } else {
    index = Math.min(sb.count - 1, Math.max(0, Math.floor(t / sb.interval)));
  }
  const sheet = Math.floor(index / per);
  const i = index % per;
  return { url: sb.url(sheet), sheetW: sb.w * sb.cols, sheetH: sb.h * sb.rows, x: (i % sb.cols) * sb.w, y: Math.floor(i / sb.cols) * sb.h, w: sb.w, h: sb.h };
}

// ---- JSON helpers, as Innertube.java

export function text(t: any): string | null {
  if (!t) return null;
  if (typeof t.simpleText === 'string') return t.simpleText;
  if (Array.isArray(t.runs)) return t.runs.map((r: any) => r.text ?? '').join('');
  return null;
}

/** Every object under `key`, depth first. */
export function collect(node: any, key: string, out: any[]) {
  if (Array.isArray(node)) for (const x of node) collect(x, key, out);
  else if (node && typeof node === 'object') {
    if (node[key] && typeof node[key] === 'object') out.push(node[key]);
    for (const k of Object.keys(node)) collect(node[k], key, out);
  }
}

export function find(node: any, key: string): any {
  if (Array.isArray(node)) {
    for (const x of node) {
      const f = find(x, key);
      if (f) return f;
    }
  } else if (node && typeof node === 'object') {
    if (node[key] && typeof node[key] === 'object') return node[key];
    for (const k of Object.keys(node)) {
      const f = find(node[k], key);
      if (f) return f;
    }
  }
  return null;
}

function thumb(holder: any, height: number): string | undefined {
  const a = holder?.thumbnails;
  if (!a?.length) return undefined;
  let best = a[0];
  for (const x of a) if (Math.abs((x.height ?? 0) - height) < Math.abs((best.height ?? 0) - height)) best = x;
  const u: string = best.url;
  return u.startsWith('//') ? 'https:' + u : u;
}
