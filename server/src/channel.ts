import type { Card, ChannelPage, ChannelSort, ChannelTab, FeedTab, Page } from './types.js';
import { ContinuationStore } from './continuations.js';
import { badRequest, expired, notFound } from './errors.js';
import { toAbout } from './yt/about.js';
import { channelCards } from './yt/channelCards.js';
import { featuredVideo, toChannelHeader, toShelves } from './yt/channel.js';
import { youtube } from './yt/client.js';
import { at, str } from './yt/nodes.js';

export interface Feed {
  videos?: unknown[];
  playlists?: unknown[];
  has_continuation?: boolean;
  readonly filters?: string[];
  applyFilter?(name: string): Promise<Feed>;
  getContinuation(): Promise<Feed>;
}

export interface Flags {
  has_videos?: boolean;
  has_shorts?: boolean;
  has_live_streams?: boolean;
  has_podcasts?: boolean;
  has_playlists?: boolean;
  has_community?: boolean;
  has_search?: boolean;
}

export interface Channel extends Flags {
  header?: unknown;
  metadata?: unknown;
  current_tab?: unknown;
  getVideos(): Promise<Feed>;
  getShorts(): Promise<Feed>;
  getLiveStreams(): Promise<Feed>;
  getPodcasts(): Promise<Feed>;
  getPlaylists(): Promise<Feed>;
  getAbout(): Promise<unknown>;
}

const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;
const HANDLE = /^@[\p{L}\p{N}._-]{1,100}$/u;
const feedTabs: FeedTab[] = ['home', 'videos', 'shorts', 'live', 'podcasts', 'playlists'];
const SORTS: ChannelSort[] = ['latest', 'popular', 'oldest'];
const SORTABLE: FeedTab[] = ['videos', 'shorts', 'live'];
const store = new ContinuationStore<Feed>();

export const parseTab = (raw: unknown): FeedTab =>
  feedTabs.includes(raw as FeedTab) ? (raw as FeedTab) : 'home';
export const parseSort = (raw: unknown): ChannelSort =>
  SORTS.includes(raw as ChannelSort) ? (raw as ChannelSort) : 'latest';

export function feedPage(feed: Feed): Page<Card> {
  const items = channelCards([...(feed.videos ?? []), ...(feed.playlists ?? [])]);
  return { items, continuation: feed.has_continuation ? store.put(feed) : undefined };
}

const flagged: [ChannelTab, keyof Flags][] = [
  ['videos', 'has_videos'],
  ['shorts', 'has_shorts'],
  ['live', 'has_live_streams'],
  ['podcasts', 'has_podcasts'],
  ['playlists', 'has_playlists'],
  ['posts', 'has_community'],
];

// The tabs the channel really has, in YouTube's order; YouTube hides the others and so do we.
export const tabsOf = (c: Flags): ChannelTab[] => [
  'home',
  ...flagged.filter(([, flag]) => c[flag]).map(([tab]) => tab),
];

// The sort chips are read by position (measured: "Más recientes · Populares · Más antiguos").
export function filtersOf(feed: Feed): string[] {
  try {
    return feed.filters ?? [];
  } catch {
    return [];
  }
}

export async function sorted(feed: Feed, sort: ChannelSort): Promise<Feed> {
  const name = filtersOf(feed)[SORTS.indexOf(sort)];
  return sort === 'latest' || !name || !feed.applyFilter ? feed : feed.applyFilter(name);
}

export async function resolveChannel(ref: string): Promise<string> {
  if (CHANNEL_ID.test(ref)) return ref;
  if (!HANDLE.test(ref)) throw badRequest();
  const endpoint = await (
    await youtube()
  ).resolveURL(`https://www.youtube.com/${encodeURIComponent(ref).replace('%40', '@')}`);
  const id = str(at(endpoint, 'payload', 'browseId'));
  if (!id || !CHANNEL_ID.test(id)) throw notFound();
  return id;
}

export async function loadChannel<T = Channel>(ref: string): Promise<{ id: string; data: T }> {
  const id = await resolveChannel(ref);
  const data = await (await youtube()).getChannel(id).catch(() => {
    throw notFound();
  });
  return { id, data: data as unknown as T };
}

const loaders: Record<Exclude<FeedTab, 'home'>, (c: Channel) => Promise<Feed>> = {
  videos: (c) => c.getVideos(),
  shorts: (c) => c.getShorts(),
  live: (c) => c.getLiveStreams(),
  podcasts: (c) => c.getPodcasts(),
  playlists: (c) => c.getPlaylists(),
};

async function feedTab(c: Channel, tab: Exclude<FeedTab, 'home'>, sort: ChannelSort) {
  const feed = await loaders[tab](c);
  const sortable = SORTABLE.includes(tab) && filtersOf(feed).length >= SORTS.length;
  return { ...feedPage(sortable ? await sorted(feed, sort) : feed), sortable };
}

function homeTab(c: Channel) {
  const sections = (at(c.current_tab, 'content', 'contents') as unknown[] | undefined) ?? [];
  return { items: [], shelves: toShelves(sections), featured: featuredVideo(sections) };
}

// The About dialog is one more request; a channel without it still renders its page.
const aboutOf = (c: Channel) =>
  Promise.resolve()
    .then(() => c.getAbout())
    .then(toAbout, () => undefined);

export async function channel(ref: string, tab: FeedTab, sort: ChannelSort = 'latest'): Promise<ChannelPage> {
  const { id, data } = await loadChannel(ref);
  const header = { ...toChannelHeader(id, data.header, data.metadata), tabs: tabsOf(data) };
  const searchable = !!data.has_search;
  if (tab !== 'home') return { header: { ...header, searchable }, tab, ...(await feedTab(data, tab, sort)) };
  return { header: { ...header, searchable, about: await aboutOf(data) }, tab, ...homeTab(data) };
}

export async function moreChannel(token: string): Promise<Page<Card>> {
  const feed = store.take(token);
  if (!feed) throw expired();
  return feedPage(await feed.getContinuation());
}
