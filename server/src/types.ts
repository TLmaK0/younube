// The API's shapes. The web imports these as types (one table, never a copy).
import type { CaptionTrack, Storyboard } from './types/player.js';

export interface ChannelRef {
  id: string;
  name: string;
  avatar?: string;
  verified?: boolean;
}

export interface VideoCard {
  kind: 'video';
  id: string;
  title: string;
  thumbnail: string;
  duration?: string;
  views?: string;
  published?: string;
  live: boolean;
  channel?: ChannelRef;
  snippet?: string;
}

export interface ShortCard {
  kind: 'short';
  id: string;
  title: string;
  thumbnail: string;
  views?: string;
}

export interface ChannelCard {
  kind: 'channel';
  id: string;
  name: string;
  avatar?: string;
  handle?: string;
  subscribers?: string;
  description?: string;
}

export interface PlaylistCard {
  kind: 'playlist';
  id: string;
  title: string;
  thumbnail: string;
  count?: string;
  channel?: ChannelRef;
}

export type Card = VideoCard | ShortCard | ChannelCard | PlaylistCard;

export interface Page<T> {
  items: T[];
  continuation?: string;
}

export interface Streams {
  id: string;
  live: boolean;
  duration?: number;
  /** our rewritten HLS master, played by hls.js */
  hls?: string;
  /** proxied progressive 360p fallback */
  progressive?: string;
  /** proxied m4a audio (itag 140) */
  audio?: string;
  /** upstream master URL, kept server-side to build `hls` */
  master?: string;
  captions?: CaptionTrack[];
  /** upstream timedtext URL of each caption track, kept server-side */
  captionSources?: Record<string, string>;
  storyboard?: Storyboard;
  chapters?: Chapter[];
}

export interface VideoDetails {
  id: string;
  title: string;
  description: string;
  views?: string;
  /** "1839 M de visualizaciones", shown while the description is collapsed */
  shortViews?: string;
  /** "1839 M" — what InnerTube sends instead of shortViews in some responses (measured 2026-11-22) */
  compactViews?: string;
  viewCount?: number;
  published?: string;
  relative?: string;
  likes?: number;
  live: boolean;
  channel: ChannelRef & { subscribers?: string };
  related: Card[];
  relatedContinuation?: string;
  /** the hashtags YouTube shows next to the views, e.g. "#OfficialMusicVideo" */
  hashtags?: string[];
  chapters?: Chapter[];
  /** the largest thumbnail YouTube lists for the video: the player's poster before playback */
  thumbnail?: string;
}

export interface Comment {
  id: string;
  author: string;
  authorId?: string;
  avatar?: string;
  text: string;
  published?: string;
  likes?: string;
  /** YouTube's reply count as it writes it ("663", "1,2 K") */
  replies?: string;
  /** opaque token for /api/replies; present when the thread has replies */
  repliesToken?: string;
  pinned: boolean;
  hearted: boolean;
  byOwner: boolean;
}

export interface Chapter {
  title: string;
  /** seconds from the start */
  start: number;
  thumbnail?: string;
}

export type CommentSort = 'top' | 'newest';

export interface CommentsPage extends Page<Comment> {
  count?: string;
  /** YouTube's header, e.g. "2.462.479 comentarios" */
  total?: string;
}

export * from './types/channel.js';
export * from './types/library.js';
export * from './types/hashtag.js';
export * from './types/player.js';
export * from './types/search.js';
