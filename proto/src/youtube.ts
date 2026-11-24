// YouNube's core, the same on every platform (issue #73): YouTube's TV pages read as rows of cards,
// login with a TV code, and the stream to play. Ported from the Android app's Surface/Cards/Innertube.
import { Innertube, Platform } from 'youtubei.js';
import './net';
import AsyncStorage from '@react-native-async-storage/async-storage';

// youtubei.js leaves running YouTube's player script (signature and `n` deciphering) to the platform.
Platform.shim.eval = async (data: { output: string }, env: Record<string, string>) => {
  const p: string[] = [];
  if (env.n) p.push(`n: exportedVars.nFunction(${JSON.stringify(env.n)})`);
  if (env.sig) p.push(`sig: exportedVars.sigFunction(${JSON.stringify(env.sig)})`);
  // eslint-disable-next-line no-new-func
  return new Function(`${data.output}\nreturn { ${p.join(', ')} }`)();
};

export type Video = {
  kind: 'video';
  id: string;
  title: string;
  channel?: string;
  detail?: string;
  thumb?: string;
  duration?: string;
  live?: boolean;
  watched?: number; // % already seen (the red line)
};
export type Shelf = { title: string; items: Video[] };
export type Stream = { url: string; live: boolean; title: string; channel: string; detail: string };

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

/** Login with a TV code: `onCode` gets the code to type at yout.ube/activate; resolves when done. */
export async function signIn(onCode: (code: string, url: string) => void): Promise<void> {
  const it = await youtube();
  it.session.on('auth-pending', (d: any) => onCode(d.user_code, d.verification_url));
  it.session.on('auth', ({ credentials }: any) => save(credentials));
  await it.session.signIn();
}

// ---- pages of YouTube's TV client

/** Inicio: the account's home when signed in; signed out (the TV home is empty) the live and news topics. */
export async function home(): Promise<Shelf[]> {
  const shelves = await browse('FEwhat_to_watch');
  if (shelves.length) return shelves;
  return [...(await browse('FEtopics_live')), ...(await browse('FEtopics_news'))];
}

export async function browse(browseId: string): Promise<Shelf[]> {
  const it = await youtube();
  const r: any = await it.actions.execute('/browse', { browseId, client: 'TV', parse: false });
  return parse(r.data ?? r);
}

export function parse(r: any): Shelf[] {
  const out: Shelf[] = [];
  const list = find(r, 'sectionListRenderer') ?? find(r, 'sectionListContinuation');
  for (const section of list?.contents ?? []) {
    const shelf = section.shelfRenderer;
    const l = shelf?.content?.horizontalListRenderer ?? shelf?.content?.gridRenderer;
    if (!l) continue;
    const items = tiles(l.items);
    if (items.length) out.push({ title: shelfTitle(shelf), items });
  }
  return out;
}

function shelfTitle(shelf: any): string {
  const h = shelf.headerRenderer?.shelfHeaderRenderer;
  return text(h?.title) ?? text(h?.avatarLockup?.avatarLockupRenderer?.title) ?? '';
}

function tiles(items: any[] | undefined): Video[] {
  const out: Video[] = [];
  for (const i of items ?? []) {
    const tile = i.tileRenderer; // adSlotRenderer and anything else is not a card
    if (!tile) continue;
    const v = card(tile);
    if (v) out.push(v);
  }
  return out;
}

function card(tile: any): Video | null {
  const header = find(tile.header, 'tileHeaderRenderer');
  const meta = find(tile.metadata, 'tileMetadataRenderer') ?? find(header?.thumbnailOverlays, 'tileMetadataRenderer');
  const watch = find(tile.onSelectCommand, 'watchEndpoint');
  const id = watch?.videoId ?? (tile.contentType === 'TILE_CONTENT_TYPE_VIDEO' ? tile.contentId : null);
  if (!id) return null; // channels and pages: not in the prototype
  const lines = (meta?.lines ?? []).map((l: any) =>
    (l.lineRenderer?.items ?? [])
      .map((x: any) => x.lineItemRenderer)
      .filter((x: any) => x && !x.badge)
      .map((x: any) => text(x.text))
      .filter((t: string | null) => t)
      .join(' ')
      .replace(/ /g, ' '),
  ).filter(Boolean);
  const v: Video = { kind: 'video', id, title: text(meta?.title) ?? '', thumb: thumb(header?.thumbnail, 360) };
  v.channel = lines[0];
  v.detail = lines[1];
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

// ---- the stream: HLS everywhere, the one format ExoPlayer, AVPlayer and webOS all play

/**
 * Videos come from the iOS client (HLS up to 4K, no deciphering); live streams from the Android
 * client: the iOS one gives no HLS for them and the mobile web one's segments answer 403 (checked
 * 2026-11-24 with Node, AVPlayer's and ExoPlayer's user agents).
 */
export async function stream(id: string): Promise<Stream> {
  const it = await youtube();
  let info: any = await it.getBasicInfo(id, { client: 'IOS' });
  const live = !!info.basic_info?.is_live;
  if (live || !info.streaming_data?.hls_manifest_url) info = await it.getBasicInfo(id, { client: 'ANDROID' });
  const url = info.streaming_data?.hls_manifest_url;
  if (!url) throw new Error(info.playability_status?.reason || 'Este vídeo no se puede reproducir');
  const b = info.basic_info ?? {};
  return {
    url,
    live,
    title: b.title ?? '',
    channel: b.author ?? b.channel?.name ?? '',
    detail: Number.isFinite(Number(b.view_count)) && b.view_count != null ? `${Number(b.view_count).toLocaleString('es-ES')} visualizaciones` : '',
  };
}

// ---- JSON helpers, as Innertube.java

export function text(t: any): string | null {
  if (!t) return null;
  if (typeof t.simpleText === 'string') return t.simpleText;
  if (Array.isArray(t.runs)) return t.runs.map((r: any) => r.text ?? '').join('');
  return null;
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
