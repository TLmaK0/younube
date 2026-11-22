import type { Comment, CommentSort, CommentsPage, Page } from './types.js';
import { ContinuationStore } from './continuations.js';
import { badRequest, expired } from './errors.js';
import { VIDEO_ID } from './media/ytdlp.js';
import { youtube } from './yt/client.js';
import { toComment } from './yt/comments.js';
import { at, isNode, str, type Node } from './yt/nodes.js';

export interface CommentFeed {
  contents?: unknown[];
  header?: unknown;
  has_continuation?: boolean;
  getContinuation(): Promise<CommentFeed>;
}

// A thread before its replies are loaded (getReplies) and every replies page after (getContinuation)
// share this shape in youtubei.js.
export interface ReplyFeed {
  replies?: unknown[];
  has_continuation?: boolean;
  getContinuation(): Promise<ReplyFeed>;
}

interface Thread extends Node {
  has_replies?: boolean;
  getReplies?: () => Promise<ReplyFeed>;
}

const commentStore = new ContinuationStore<CommentFeed>();
// Every listed thread with replies gets a token, so this one is larger than a page store.
const replyStore = new ContinuationStore<() => Promise<ReplyFeed>>(4000);
const SORTS: Record<CommentSort, 'TOP_COMMENTS' | 'NEWEST_FIRST'> = {
  top: 'TOP_COMMENTS',
  newest: 'NEWEST_FIRST',
};

function withReplies(thread: Thread, comment: Comment): Comment {
  const load = thread.getReplies?.bind(thread);
  if (!comment.replies || !load) return comment;
  return { ...comment, repliesToken: replyStore.put(load) };
}

function threads(nodes: unknown[] | undefined): Comment[] {
  return (nodes ?? []).filter(isNode).flatMap((thread) => {
    const comment = toComment(thread);
    return comment ? [withReplies(thread as Thread, comment)] : [];
  });
}

export function commentsPage(feed: CommentFeed): CommentsPage {
  return {
    items: threads(feed.contents),
    count: str(at(feed.header, 'comments_count', 'text')),
    total: str(at(feed.header, 'count', 'text')),
    continuation: feed.has_continuation ? commentStore.put(feed) : undefined,
  };
}

export function repliesPage(feed: ReplyFeed): Page<Comment> {
  const items = (feed.replies ?? []).filter(isNode).flatMap((r) => toComment(r) ?? []);
  const next = feed.has_continuation ? replyStore.put(() => feed.getContinuation()) : undefined;
  return { items: items.map((c) => ({ ...c, replies: undefined })), continuation: next };
}

function take<T>(store: ContinuationStore<T>, token: string): T {
  const value = store.take(token);
  if (!value) throw expired();
  return value;
}

function sortOf(sort: string | undefined): 'TOP_COMMENTS' | 'NEWEST_FIRST' {
  const key = (sort ?? 'top') as CommentSort;
  if (!Object.hasOwn(SORTS, key)) throw badRequest();
  return SORTS[key];
}

export async function comments(id: string, cont?: string, sort?: string): Promise<CommentsPage> {
  if (cont) return commentsPage(await take(commentStore, cont).getContinuation());
  const order = sortOf(sort);
  if (!VIDEO_ID.test(id)) throw badRequest();
  return commentsPage((await (await youtube()).getComments(id, order)) as unknown as CommentFeed);
}

export async function replies(token: string): Promise<Page<Comment>> {
  return repliesPage(await take(replyStore, token)());
}
