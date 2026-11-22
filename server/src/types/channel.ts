import type { Card, Page } from '../types.js';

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
