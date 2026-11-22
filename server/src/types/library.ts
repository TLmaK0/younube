import type { Card, ChannelRef, Page, VideoCard } from '../types.js';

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

export interface PlaylistDetails extends Page<Card> {
  id: string;
  title: string;
  owner?: ChannelRef;
  count?: string;
  views?: string;
  updated?: string;
  thumbnail?: string;
  description?: string;
}
