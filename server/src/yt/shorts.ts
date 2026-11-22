import type { ShortCard } from '../types.js';
import { at, bestImage, str, text, type Node } from './nodes.js';

export function fromShortsLockup(node: Node): ShortCard | undefined {
  const id = str(at(node, 'on_tap_endpoint', 'payload', 'videoId'));
  if (!id) return undefined;
  return {
    kind: 'short',
    id,
    title: text(at(node, 'overlay_metadata', 'primary_text')) ?? '',
    thumbnail:
      bestImage(at(node, 'thumbnail_view_model', 'image')) ?? `https://i.ytimg.com/vi/${id}/oardefault.jpg`,
    views: text(at(node, 'overlay_metadata', 'secondary_text')),
  };
}
