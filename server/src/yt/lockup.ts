import type { Card, ChannelCard, ChannelRef, PlaylistCard, VideoCard } from '../types.js';
import { at, bestImage, deepFind, first, list, str, text, type Node } from './nodes.js';

// LockupView is InnerTube's current card for videos, playlists and channels.

function rows(node: Node): string[][] {
  return list(at(node, 'metadata', 'metadata', 'metadata_rows')).map((row) =>
    list(at(row, 'metadata_parts'))
      .map((part) => text(at(part, 'text')) ?? text(at(part, 'avatar_stack', 'text')))
      .filter((t): t is string => t !== undefined),
  );
}

function badges(thumbnail: unknown): Node[] {
  return list(at(thumbnail, 'overlays')).flatMap((o) => list(at(o, 'badges'))) as Node[];
}

function channelOf(node: Node, firstRow: string[]): ChannelRef | undefined {
  const id =
    str(deepFind(at(node, 'metadata', 'metadata'), 'browseId')) ??
    str(deepFind(at(node, 'metadata', 'image'), 'browseId'));
  const name = firstRow[0];
  if (!id || !name) return undefined;
  return { id, name, avatar: bestImage(at(node, 'metadata', 'image', 'avatar', 'image')) };
}

function liveBadge(badge: Node | undefined): boolean {
  return badge?.badge_style === 'THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE';
}

function visuals(node: Node, id: string): { title: string; thumbnail: string } {
  return {
    title: first(text(at(node, 'metadata', 'title')), '') as string,
    thumbnail: first(
      bestImage(at(node, 'content_image', 'image')),
      `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    ) as string,
  };
}

// Search and home write "channel · views · age" in one row; the watch-next column writes the
// channel alone and "views age" in the row below (measured 2026-11-22).
function stats(all: string[][]): { views?: string; published?: string; rest: string[][] } {
  const [head = [], ...rest] = all;
  if (head.length > 1) return { views: head[1], published: head[2], rest };
  const [line = [], ...tail] = rest;
  return { views: line[0], published: line[1], rest: tail };
}

function video(node: Node, id: string): VideoCard {
  const all = rows(node);
  const { views, published, rest } = stats(all);
  const badge = badges(node.content_image)[0];
  const live = liveBadge(badge);
  return {
    kind: 'video',
    id,
    ...visuals(node, id),
    duration: live ? undefined : str(badge?.text),
    views,
    published,
    live,
    channel: channelOf(node, all[0] ?? []),
    snippet: rest.flat().join(' ') || undefined,
  };
}

function playlist(node: Node, id: string): PlaylistCard {
  const [first = []] = rows(node);
  return {
    kind: 'playlist',
    id,
    title: text(at(node, 'metadata', 'title')) ?? '',
    thumbnail: bestImage(at(node, 'content_image', 'primary_thumbnail', 'image')) ?? '',
    count: str(badges(at(node, 'content_image', 'primary_thumbnail'))[0]?.text),
    channel: channelOf(node, first),
  };
}

function channel(node: Node, id: string): ChannelCard {
  const [first = [], second = []] = rows(node);
  return {
    kind: 'channel',
    id,
    name: text(at(node, 'metadata', 'title')) ?? '',
    avatar: bestImage(deepFind(node, 'avatar')),
    handle: first.find((t) => t.startsWith('@')),
    subscribers: first.find((t) => !t.startsWith('@')),
    description: second[0],
  };
}

const builders: Record<string, (node: Node, id: string) => Card> = {
  VIDEO: video,
  PLAYLIST: playlist,
  CHANNEL: channel,
};

export function fromLockup(node: Node): Card | undefined {
  const id = str(node.content_id);
  const build = builders[str(node.content_type) ?? ''];
  return id && build ? build(node, id) : undefined;
}
