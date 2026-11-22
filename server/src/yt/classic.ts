import type { ChannelCard, VideoCard } from '../types.js';
import { at, bestImage, list, str, text, type Node } from './nodes.js';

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

export function fromVideo(node: Node): VideoCard | undefined {
  const id = str(node.video_id);
  if (!id) return undefined;
  const author = node.author;
  return {
    kind: 'video',
    id,
    title: text(node.title) ?? '',
    thumbnail: bestImage(node.thumbnails) ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    duration: text(node.length_text),
    views: text(node.short_view_count) ?? text(node.view_count),
    published: text(node.published),
    live: isLive(node),
    channel: str(at(author, 'id'))
      ? {
          id: String(at(author, 'id')),
          name: text(at(author, 'name')) ?? '',
          avatar: bestImage(at(author, 'thumbnails')),
          verified: verified(author),
        }
      : undefined,
    snippet: text(at(node, 'snippets', 0, 'text')) ?? text(node.description_snippet),
  };
}

// InnerTube's Channel renderer puts the handle in `subscriber_count` and the subscribers in
// `video_count` (measured 2026-11-22); read by shape, not by name.
export function fromChannel(node: Node): ChannelCard | undefined {
  const id = str(node.id) ?? str(at(node, 'author', 'id'));
  if (!id) return undefined;
  const counts = [text(node.subscriber_count), text(node.video_count)].filter((t): t is string => !!t);
  return {
    kind: 'channel',
    id,
    name: text(at(node, 'author', 'name')) ?? '',
    avatar: bestImage(at(node, 'author', 'thumbnails')),
    handle: counts.find((t) => t.startsWith('@')),
    subscribers: counts.find((t) => !t.startsWith('@')),
    description: text(node.description_snippet),
  };
}
