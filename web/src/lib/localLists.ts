import type { Library, VideoCard } from '../../../server/src/types';
import type { TextKey } from './i18n';

export interface LocalList {
  id: string;
  title?: string;
  titleKey?: TextKey;
  videos: VideoCard[];
  kind: 'watchLater' | 'liked' | 'playlist';
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// WL and LL are YouTube's own ids for Watch later and Liked videos; our playlists are UUIDs.
export function isLocal(id: string): boolean {
  return id === 'WL' || id === 'LL' || UUID.test(id);
}

export function localList(lib: Library | undefined, id: string): LocalList | undefined {
  if (!lib) return undefined;
  if (id === 'WL') return { id, titleKey: 'nav.watchLater', videos: lib.watchLater, kind: 'watchLater' };
  if (id === 'LL') return { id, titleKey: 'nav.liked', videos: lib.liked, kind: 'liked' };
  const p = lib.playlists.find((x) => x.id === id);
  return p && { id, title: p.title, videos: p.videos, kind: 'playlist' };
}
