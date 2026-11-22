import type { Card, Page, VideoCard } from '../types.js';

export interface Shelf {
  title: string;
  items: Card[];
  /** the playlist behind the shelf, when it is one: its title links to it */
  playlist?: string;
  /** the first video of "Play all" (with `playlist`) */
  playAll?: string;
}

export interface ChannelLink {
  title: string;
  /** the destination, unwrapped from YouTube's /redirect */
  url: string;
  /** the short form YouTube prints, e.g. "nasa.gov" */
  label: string;
}

// YouTube's About dialog ("...más" on the description).
export interface ChannelAbout {
  description?: string;
  links: ChannelLink[];
  joined?: string;
  views?: string;
  videos?: string;
  subscribers?: string;
  country?: string;
  url?: string;
}

export type ChannelTab = 'home' | 'videos' | 'shorts' | 'live' | 'podcasts' | 'playlists' | 'posts';
/** the tabs whose content is a feed of cards (posts have their own route) */
export type FeedTab = Exclude<ChannelTab, 'posts'>;
export type ChannelSort = 'latest' | 'popular' | 'oldest';

export interface ChannelHeader {
  id: string;
  name: string;
  avatar?: string;
  banner?: string;
  handle?: string;
  subscribers?: string;
  videos?: string;
  description?: string;
  verified?: boolean;
  /** the video the channel is streaming right now (the avatar's DIRECTO badge) */
  liveVideo?: string;
  /** the tabs this channel has, in YouTube's order; absent ones are hidden */
  tabs?: ChannelTab[];
  searchable?: boolean;
  about?: ChannelAbout;
}

// The home tab's player-sized featured video.
export interface FeaturedVideo {
  id: string;
  title?: string;
  views?: string;
  published?: string;
  description?: string;
}

export interface ChannelPage extends Page<Card> {
  header: ChannelHeader;
  tab: FeedTab;
  shelves?: Shelf[];
  featured?: FeaturedVideo;
  /** the tab offers YouTube's "Más recientes · Populares · Más antiguos" chips */
  sortable?: boolean;
}

// A post of the Publicaciones tab.
export interface Post {
  id: string;
  author: string;
  avatar?: string;
  text: string;
  published?: string;
  likes?: string;
  comments?: string;
  images: string[];
  video?: VideoCard;
}
