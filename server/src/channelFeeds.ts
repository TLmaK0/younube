import type { Card, Page, Post } from './types.js';
import { feedPage, loadChannel, type Feed, type Flags } from './channel.js';
import { ContinuationStore } from './continuations.js';
import { badRequest, expired, notFound } from './errors.js';
import { toPosts } from './yt/posts.js';

export interface PostFeed {
  posts?: unknown[];
  has_continuation?: boolean;
  getContinuation(): Promise<PostFeed>;
}

interface Searchable extends Flags {
  getCommunity(): Promise<PostFeed>;
  search(query: string): Promise<Feed>;
}

const store = new ContinuationStore<PostFeed>();

export function postsPage(feed: PostFeed): Page<Post> {
  return {
    items: toPosts(feed.posts ?? []),
    continuation: feed.has_continuation ? store.put(feed) : undefined,
  };
}

// The Publicaciones tab. A channel without it answers an empty page, as YouTube shows no tab.
export async function channelPosts(ref: string): Promise<Page<Post>> {
  const { data } = await loadChannel<Searchable>(ref);
  return data.has_community ? postsPage(await data.getCommunity()) : { items: [] };
}

export async function morePosts(token: string): Promise<Page<Post>> {
  const feed = store.take(token);
  if (!feed) throw expired();
  return postsPage(await feed.getContinuation());
}

// The magnifier at the end of the tabs: a search inside the channel, paged like a tab.
export async function channelSearch(ref: string, query: string): Promise<Page<Card>> {
  const q = query.trim();
  if (!q || q.length > 200) throw badRequest();
  const { data } = await loadChannel<Searchable>(ref);
  if (!data.has_search) throw notFound();
  return feedPage(await data.search(q));
}
