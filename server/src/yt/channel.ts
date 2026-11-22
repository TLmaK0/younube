import type { ChannelHeader, Shelf } from '../types.js';
import { toCards } from './cards.js';
import { at, bestImage, first, isNode, list, str, text } from './nodes.js';

function metadataTexts(header: unknown): string[] {
  return list(at(header, 'content', 'metadata', 'metadata_rows'))
    .flatMap((row) => list(at(row, 'metadata_parts')))
    .map((part) => text(at(part, 'text')))
    .filter((t): t is string => !!t);
}

const pick = (texts: string[], re: RegExp) => texts.find((t) => re.test(t));

export function toChannelHeader(id: string, header: unknown, meta: unknown): ChannelHeader {
  const texts = metadataTexts(header);
  return {
    id,
    name: first(text(at(header, 'content', 'title', 'text')), str(at(meta, 'title')), '') as string,
    avatar: first(
      bestImage(at(header, 'content', 'image', 'avatar', 'image')),
      bestImage(at(meta, 'avatar')),
    ),
    banner: bestImage(at(header, 'content', 'banner', 'image')),
    handle: pick(texts, /^@/),
    subscribers: pick(texts, /suscriptor|subscriber/i),
    videos: pick(texts, /vídeo|video/i),
    description: first(
      text(at(header, 'content', 'description', 'description')),
      str(at(meta, 'description')),
    ),
  };
}

// A channel's home tab: ItemSection > Shelf > HorizontalList of cards, plus the featured player.
export function toShelves(sections: unknown[]): Shelf[] {
  return sections
    .flatMap((s) => list(at(s, 'contents')))
    .filter((n) => isNode(n) && n.type === 'Shelf')
    .map((shelf) => ({
      title: first(text(at(shelf, 'title')), '') as string,
      items: toCards(list(at(shelf, 'content', 'items'))),
    }))
    .filter((shelf) => shelf.items.length > 0);
}

export function featuredVideo(sections: unknown[]): string | undefined {
  const player = sections
    .flatMap((s) => list(at(s, 'contents')))
    .find((n) => isNode(n) && n.type === 'ChannelVideoPlayer');
  return str(at(player, 'id'));
}
