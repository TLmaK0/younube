import type { Card, ChannelRef, PlaylistDetails } from '../types.js';
import { at, bestImage, first, str, text } from './nodes.js';

function ownerOf(info: unknown): ChannelRef | undefined {
  const id = str(at(info, 'author', 'id'));
  if (!id) return undefined;
  const name = first(text(at(info, 'author', 'name')), '') as string;
  return { id, name, avatar: bestImage(at(info, 'author', 'thumbnails')) };
}

export function toPlaylist(id: string, info: unknown, items: Card[], continuation?: string): PlaylistDetails {
  return {
    id,
    title: first(text(at(info, 'title')), '') as string,
    owner: ownerOf(info),
    count: text(at(info, 'total_items')),
    views: text(at(info, 'views')),
    updated: text(at(info, 'last_updated')),
    thumbnail: bestImage(at(info, 'thumbnails')),
    description: text(at(info, 'description')),
    items,
    continuation,
  };
}
