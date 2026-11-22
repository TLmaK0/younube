import type { ChannelCard, ChannelRef, VideoCard } from '../types.js';
import { at, bestImage, first, list, str, text, type Node } from './nodes.js';

// The classic renderers (Video, Channel) that InnerTube still serves to part of its traffic,
// A/B against LockupView (measured: the same query returned either format on consecutive calls).

function isLive(node: Node): boolean {
  return list(node.badges).some((b) => at(b, 'style') === 'BADGE_STYLE_TYPE_LIVE_NOW');
}

function verified(author: unknown): boolean {
  return (
    at(author, 'is_verified') === true ||
    list(at(author, 'badges')).some((b) => /VERIFIED/.test(String(at(b, 'style'))))
  );
}

function authorOf(author: unknown): ChannelRef | undefined {
  const id = str(at(author, 'id'));
  if (!id) return undefined;
  const name = first(text(at(author, 'name')), '') as string;
  return { id, name, avatar: bestImage(at(author, 'thumbnails')), verified: verified(author) };
}

export function fromVideo(node: Node): VideoCard | undefined {
  const id = str(node.video_id);
  if (!id) return undefined;
  return {
    kind: 'video',
    id,
    title: first(text(node.title), '') as string,
    thumbnail: first(bestImage(node.thumbnails), `https://i.ytimg.com/vi/${id}/hqdefault.jpg`) as string,
    duration: text(node.length_text),
    views: first(text(node.short_view_count), text(node.view_count)),
    published: text(node.published),
    live: isLive(node),
    channel: authorOf(node.author),
    snippet: first(text(at(node, 'snippets', 0, 'text')), text(node.description_snippet)),
  };
}

// InnerTube's Channel renderer puts the handle in `subscriber_count` and the subscribers in
// `video_count` (measured 2026-11-22); read by shape, not by name.
export function fromChannel(node: Node): ChannelCard | undefined {
  const id = first(str(node.id), str(at(node, 'author', 'id')));
  if (!id) return undefined;
  const counts = [text(node.subscriber_count), text(node.video_count)].filter((t): t is string => !!t);
  return {
    kind: 'channel',
    id,
    name: first(text(at(node, 'author', 'name')), '') as string,
    avatar: bestImage(at(node, 'author', 'thumbnails')),
    handle: counts.find((t) => t.startsWith('@')),
    subscribers: counts.find((t) => !t.startsWith('@')),
    description: text(node.description_snippet),
  };
}

// A channel home's "Other channels" shelf: GridChannel tiles name the subscribers in `subscribers`
// and the uploads in `video_count` (measured on @NASA, 2026-11-22).
export function fromGridChannel(node: Node): ChannelCard | undefined {
  const id = str(node.id);
  if (!id) return undefined;
  return {
    kind: 'channel',
    id,
    name: first(text(at(node, 'author', 'name')), '') as string,
    avatar: bestImage(at(node, 'author', 'thumbnails')),
    subscribers: text(node.subscribers),
  };
}
