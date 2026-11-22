import type { Card, Page, VideoDetails } from './types.js';
import { ContinuationStore } from './continuations.js';
import { badRequest, expired, ApiError } from './errors.js';
import { VIDEO_ID } from './media/ytdlp.js';
import { toCards } from './yt/cards.js';
import { youtube } from './yt/client.js';
import { toVideoDetails } from './yt/video.js';

interface RelatedFeed {
  watch_next_feed?: unknown[];
  wn_has_continuation?: boolean;
  getWatchNextContinuation(): Promise<RelatedFeed>;
}

const relatedStore = new ContinuationStore<RelatedFeed>();

function checkId(id: string): void {
  if (!VIDEO_ID.test(id)) throw badRequest();
}

export function relatedPage(feed: RelatedFeed): Page<Card> {
  const items = toCards([...(feed.watch_next_feed ?? [])]);
  return { items, continuation: feed.wn_has_continuation ? relatedStore.put(feed) : undefined };
}

export async function video(id: string): Promise<VideoDetails> {
  checkId(id);
  const info = await (await youtube()).getInfo(id).catch(() => {
    throw new ApiError('unavailable', 404);
  });
  const related = relatedPage(info as unknown as RelatedFeed);
  const parts = {
    basic: info.basic_info,
    primary: info.primary_info,
    secondary: info.secondary_info,
    overlays: info.player_overlays,
  };
  // YouTube leaves basic_info.id empty when it walls the video (measured 2026-11-22 on nHgCw1h6NmA
  // behind "Sign in to confirm you're not a bot"); the id asked for is the video's id.
  return { ...toVideoDetails(parts, related.items, related.continuation), id };
}

export async function moreRelated(cont: string): Promise<Page<Card>> {
  return relatedPage(await take(relatedStore, cont).getWatchNextContinuation());
}

function take<T>(store: ContinuationStore<T>, token: string): T {
  const value = store.take(token);
  if (!value) throw expired();
  return value;
}
