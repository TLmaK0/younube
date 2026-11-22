import type { Card, Comment, CommentsPage, Page, VideoDetails } from './types.js';
import { ContinuationStore } from './continuations.js';
import { badRequest, expired, ApiError } from './errors.js';
import { VIDEO_ID } from './media/ytdlp.js';
import { toCards } from './yt/cards.js';
import { youtube } from './yt/client.js';
import { toComment } from './yt/comments.js';
import { isNode } from './yt/nodes.js';
import { toVideoDetails } from './yt/video.js';

interface CommentFeed {
  contents?: unknown[];
  header?: unknown;
  has_continuation?: boolean;
  getContinuation(): Promise<CommentFeed>;
}

interface RelatedFeed {
  watch_next_feed?: unknown[];
  wn_has_continuation?: boolean;
  getWatchNextContinuation(): Promise<RelatedFeed>;
}

const commentStore = new ContinuationStore<CommentFeed>();
const relatedStore = new ContinuationStore<RelatedFeed>();

function checkId(id: string): void {
  if (!VIDEO_ID.test(id)) throw badRequest();
}

export function commentsPage(feed: CommentFeed): CommentsPage {
  const items = (feed.contents ?? [])
    .filter(isNode)
    .map(toComment)
    .filter((c): c is Comment => !!c);
  const count = (feed.header as { comments_count?: { text?: string } } | undefined)?.comments_count?.text;
  return { items, count, continuation: feed.has_continuation ? commentStore.put(feed) : undefined };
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
  const parts = { basic: info.basic_info, primary: info.primary_info, secondary: info.secondary_info };
  return toVideoDetails(parts, related.items, related.continuation);
}

export async function comments(id: string, cont?: string): Promise<CommentsPage> {
  if (cont) return commentsPage(await take(commentStore, cont).getContinuation());
  checkId(id);
  return commentsPage((await (await youtube()).getComments(id)) as unknown as CommentFeed);
}

export async function moreRelated(cont: string): Promise<Page<Card>> {
  return relatedPage(await take(relatedStore, cont).getWatchNextContinuation());
}

function take<T>(store: ContinuationStore<T>, token: string): T {
  const value = store.take(token);
  if (!value) throw expired();
  return value;
}
