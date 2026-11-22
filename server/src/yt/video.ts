import type { Card, ChannelRef, VideoDetails } from '../types.js';
import { toChapters, toHashtags } from './chapters.js';
import { at, bestImage, first, str, text } from './nodes.js';

export interface InfoParts {
  basic: unknown;
  primary: unknown;
  secondary: unknown;
  overlays?: unknown;
}

function num(value: unknown): number | undefined {
  const n = Number(value);
  return Number.isFinite(n) && value !== null && value !== undefined ? n : undefined;
}

function owner(parts: InfoParts): ChannelRef & { subscribers?: string } {
  const author = at(parts.secondary, 'owner', 'author');
  return {
    id: first(str(at(author, 'id')), str(at(parts.basic, 'channel_id')), '') as string,
    name: first(text(at(author, 'name')), str(at(parts.basic, 'author')), '') as string,
    avatar: bestImage(at(author, 'thumbnails')),
    verified: at(author, 'is_verified') === true || at(author, 'is_verified_artist') === true,
    subscribers: text(at(parts.secondary, 'owner', 'subscriber_count')),
  };
}

function counts(parts: InfoParts) {
  return {
    views: first(
      text(at(parts.primary, 'view_count', 'view_count')),
      text(at(parts.primary, 'view_count', 'short_view_count')),
    ),
    shortViews: text(at(parts.primary, 'view_count', 'short_view_count')),
    compactViews: text(at(parts.primary, 'view_count', 'extra_short_view_count')),
    viewCount: num(at(parts.basic, 'view_count')),
    likes: num(at(parts.basic, 'like_count')),
  };
}

function texts(parts: InfoParts) {
  return {
    id: first(str(at(parts.basic, 'id')), '') as string,
    title: first(text(at(parts.primary, 'title')), str(at(parts.basic, 'title')), '') as string,
    description: first(
      text(at(parts.secondary, 'description')),
      str(at(parts.basic, 'short_description')),
      '',
    ) as string,
    published: text(at(parts.primary, 'published')),
    relative: text(at(parts.primary, 'relative_date')),
  };
}

export function toVideoDetails(
  parts: InfoParts,
  related: Card[],
  relatedContinuation?: string,
): VideoDetails {
  return {
    ...texts(parts),
    ...counts(parts),
    live: at(parts.basic, 'is_live') === true,
    channel: owner(parts),
    related,
    relatedContinuation,
    hashtags: toHashtags(at(parts.primary, 'super_title_link')),
    chapters: toChapters(parts.overlays),
    thumbnail: bestImage(at(parts.basic, 'thumbnail')),
  };
}
