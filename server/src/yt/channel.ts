import type { ChannelHeader, FeaturedVideo, Shelf } from '../types.js';
import { channelCards } from './channelCards.js';
import { at, bestImage, deepFind, first, isNode, list, str, text } from './nodes.js';

function metadataTexts(header: unknown): string[] {
  return list(at(header, 'content', 'metadata', 'metadata_rows'))
    .flatMap((row) => list(at(row, 'metadata_parts')))
    .map((part) => text(at(part, 'text')))
    .filter((t): t is string => !!t);
}

const pick = (texts: string[], re: RegExp) => texts.find((t) => re.test(t));

// The verified tick is an image attached to the title run: CHECK_CIRCLE_FILLED (measured on @NASA).
const isVerified = (header: unknown) =>
  /^CHECK_CIRCLE/.test(String(deepFind(at(header, 'content', 'title'), 'imageName') ?? ''));

// A channel that is streaming makes its avatar a link to the live video ("Toca para ver en directo").
const liveVideo = (header: unknown) =>
  str(at(header, 'content', 'image', 'renderer_context', 'command_context', 'on_tap', 'payload', 'videoId'));

const badges = (header: unknown, meta: unknown) => ({
  description: first(text(at(header, 'content', 'description', 'description')), str(at(meta, 'description'))),
  verified: isVerified(header),
  liveVideo: liveVideo(header),
});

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
    ...badges(header, meta),
  };
}

const homeNodes = (sections: unknown[]) => sections.flatMap((s) => list(at(s, 'contents'))).filter(isNode);

function shelfPlaylist(shelf: unknown): string | undefined {
  const browse = str(at(shelf, 'endpoint', 'payload', 'browseId'));
  return first(
    str(at(shelf, 'play_all_button', 'endpoint', 'payload', 'playlistId')),
    browse?.startsWith('VL') ? browse.slice(2) : undefined,
  );
}

function toShelf(shelf: unknown): Shelf {
  return {
    title: first(text(at(shelf, 'title')), '') as string,
    items: channelCards(list(at(shelf, 'content', 'items'))),
    playlist: shelfPlaylist(shelf),
    playAll: str(at(shelf, 'play_all_button', 'endpoint', 'payload', 'videoId')),
  };
}

// A channel's home tab: ItemSection > Shelf > HorizontalList of cards, plus the featured player.
export function toShelves(sections: unknown[]): Shelf[] {
  return homeNodes(sections)
    .filter((n) => n.type === 'Shelf')
    .map(toShelf)
    .filter((shelf) => shelf.items.length > 0);
}

export function featuredVideo(sections: unknown[]): FeaturedVideo | undefined {
  const player = homeNodes(sections).find((n) => n.type === 'ChannelVideoPlayer');
  const id = str(at(player, 'id'));
  if (!id) return undefined;
  return {
    id,
    title: text(at(player, 'title')),
    views: text(at(player, 'view_count')),
    published: text(at(player, 'published_time')),
    description: text(at(player, 'description')),
  };
}
