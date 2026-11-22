import type { Card, ChannelPage, ChannelTab, Page } from './types.js';
import { ContinuationStore } from './continuations.js';
import { badRequest, expired, notFound } from './errors.js';
import { toCards } from './yt/cards.js';
import { featuredVideo, toChannelHeader, toShelves } from './yt/channel.js';
import { youtube } from './yt/client.js';
import { at, str } from './yt/nodes.js';

interface Feed {
  videos?: unknown[];
  playlists?: unknown[];
  has_continuation?: boolean;
  getContinuation(): Promise<Feed>;
}

interface Channel {
  header?: unknown;
  metadata?: unknown;
  current_tab?: unknown;
  getVideos(): Promise<Feed>;
  getShorts(): Promise<Feed>;
  getLiveStreams(): Promise<Feed>;
  getPlaylists(): Promise<Feed>;
}

const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;
const HANDLE = /^@[\p{L}\p{N}._-]{1,100}$/u;
const tabs: ChannelTab[] = ['home', 'videos', 'shorts', 'live', 'playlists'];
const store = new ContinuationStore<Feed>();

export const parseTab = (raw: unknown): ChannelTab =>
  tabs.includes(raw as ChannelTab) ? (raw as ChannelTab) : 'home';

export function feedPage(feed: Feed): Page<Card> {
  const items = toCards([...(feed.videos ?? []), ...(feed.playlists ?? [])]);
  return { items, continuation: feed.has_continuation ? store.put(feed) : undefined };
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

const loaders: Record<Exclude<ChannelTab, 'home'>, (c: Channel) => Promise<Feed>> = {
  videos: (c) => c.getVideos(),
  shorts: (c) => c.getShorts(),
  live: (c) => c.getLiveStreams(),
  playlists: (c) => c.getPlaylists(),
};

async function tabPage(channel: Channel, tab: ChannelTab): Promise<Omit<ChannelPage, 'header' | 'tab'>> {
  if (tab !== 'home') return feedPage(await loaders[tab](channel));
  const sections = (at(channel.current_tab, 'content', 'contents') as unknown[] | undefined) ?? [];
  return { items: [], shelves: toShelves(sections), featured: featuredVideo(sections) };
}

export async function channel(ref: string, tab: ChannelTab): Promise<ChannelPage> {
  const id = await resolveChannel(ref);
  const data = (await (await youtube()).getChannel(id).catch(() => {
    throw notFound();
  })) as unknown as Channel;
  return { header: toChannelHeader(id, data.header, data.metadata), tab, ...(await tabPage(data, tab)) };
}

export async function moreChannel(token: string): Promise<Page<Card>> {
  const feed = store.take(token);
  if (!feed) throw expired();
  return feedPage(await feed.getContinuation());
}
