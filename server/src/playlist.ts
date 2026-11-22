import type { Card, Page, PlaylistDetails } from './types.js';
import { ContinuationStore } from './continuations.js';
import { badRequest, expired, notFound } from './errors.js';
import { toCards } from './yt/cards.js';
import { youtube } from './yt/client.js';
import { toPlaylist } from './yt/playlist.js';

interface Feed {
  info?: unknown;
  items?: unknown[];
  has_continuation?: boolean;
  getContinuation(): Promise<Feed>;
}

// YouTube playlist ids: PL…, OL…, UU…, RD… mixes and friends — letters, digits, - and _.
const PLAYLIST_ID = /^[A-Za-z0-9_-]{10,64}$/;
const store = new ContinuationStore<Feed>();

export function playlistItems(feed: Feed): Page<Card> {
  return {
    items: toCards([...(feed.items ?? [])]),
    continuation: feed.has_continuation ? store.put(feed) : undefined,
  };
}

export async function playlist(id: string): Promise<PlaylistDetails> {
  if (!PLAYLIST_ID.test(id)) throw badRequest();
  const feed = (await (await youtube()).getPlaylist(id).catch(() => {
    throw notFound();
  })) as unknown as Feed;
  const page = playlistItems(feed);
  return toPlaylist(id, feed.info, page.items, page.continuation);
}

export async function morePlaylist(token: string): Promise<Page<Card>> {
  const feed = store.take(token);
  if (!feed) throw expired();
  return playlistItems(await feed.getContinuation());
}
