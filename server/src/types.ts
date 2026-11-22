// The API's shapes. The web imports these as types (one table, never a copy).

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
}

export interface VideoDetails {
  id: string;
  title: string;
  description: string;
  views?: string;
  viewCount?: number;
  published?: string;
  relative?: string;
  likes?: number;
  live: boolean;
  channel: ChannelRef & { subscribers?: string };
  related: Card[];
  relatedContinuation?: string;
}

export interface Comment {
  id: string;
  author: string;
  authorId?: string;
  avatar?: string;
  text: string;
  published?: string;
  likes?: string;
  replies?: number;
  pinned: boolean;
  hearted: boolean;
  byOwner: boolean;
}

export interface CommentsPage extends Page<Comment> {
  count?: string;
}

export interface Shelf {
  title: string;
  items: Card[];
}

export interface ChannelHeader {
  id: string;
  name: string;
  avatar?: string;
  banner?: string;
  handle?: string;
  subscribers?: string;
  videos?: string;
  description?: string;
}

export type ChannelTab = 'home' | 'videos' | 'shorts' | 'live' | 'playlists';

export interface ChannelPage extends Page<Card> {
  header: ChannelHeader;
  tab: ChannelTab;
  shelves?: Shelf[];
  featured?: string;
}

export interface LocalPlaylist {
  id: string;
  title: string;
  videos: VideoCard[];
}

export interface Library {
  subscriptions: ChannelRef[];
  history: (VideoCard & { watchedAt: number })[];
  watchLater: VideoCard[];
  liked: VideoCard[];
  playlists: LocalPlaylist[];
}
