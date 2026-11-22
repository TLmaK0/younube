import type { Card, HashtagPage, Page } from './types.js';
import { ContinuationStore } from './continuations.js';
import { badRequest, expired, notFound } from './errors.js';
import { toCards } from './yt/cards.js';
import { youtube } from './yt/client.js';
import { at, first, list, text } from './yt/nodes.js';

export interface HashtagFeed {
  header?: unknown;
  contents?: unknown;
  has_continuation?: boolean;
  getContinuation(): Promise<HashtagFeed>;
}

// Letters and digits of any script, and underscores: what YouTube links as a hashtag.
const TAG = /^[\p{L}\p{N}_]{1,100}$/u;
const store = new ContinuationStore<HashtagFeed>();

export function parseTag(raw: string): string {
  const tag = raw.replace(/^#/, '');
  if (!TAG.test(tag)) throw badRequest();
  return tag;
}

export function hashtagItems(feed: HashtagFeed): Page<Card> {
  return {
    items: toCards(list(at(feed.contents, 'contents'))),
    continuation: feed.has_continuation ? store.put(feed) : undefined,
  };
}

// PageHeader (today's shape) or the older HashtagHeader; either way a title and a counts line.
export function toHashtagPage(tag: string, feed: HashtagFeed): HashtagPage {
  const h = feed.header;
  const row = at(h, 'content', 'metadata', 'metadata_rows', 0, 'metadata_parts', 0, 'text');
  return {
    tag,
    title: first(text(at(h, 'page_title')), text(at(h, 'hashtag'))) ?? `#${tag}`,
    subtitle: first(text(row), text(at(h, 'hashtag_info_text'))),
    ...hashtagItems(feed),
  };
}

export async function hashtag(raw: string, restricted = false): Promise<HashtagPage> {
  const tag = parseTag(raw);
  const yt = await youtube(restricted);
  const feed = (await yt.getHashtag(tag).catch(() => {
    throw notFound();
  })) as unknown as HashtagFeed;
  return toHashtagPage(tag, feed);
}

export async function moreHashtag(token: string): Promise<Page<Card>> {
  const feed = store.take(token);
  if (!feed) throw expired();
  return hashtagItems(await feed.getContinuation());
}
