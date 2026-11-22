import type { TextKey } from '../lib/i18n';
import type { IconName } from './icons';

export interface GuideEntry {
  to: string;
  icon: IconName;
  label: TextKey;
}

export const mainEntries: GuideEntry[] = [
  { to: '/', icon: 'homeOutline', label: 'nav.home' },
  { to: '/shorts', icon: 'shorts', label: 'nav.shorts' },
  { to: '/feed/subscriptions', icon: 'subscriptionsOutline', label: 'nav.subscriptions' },
];

export const youEntries: GuideEntry[] = [
  { to: '/feed/history', icon: 'history', label: 'nav.history' },
  { to: '/feed/playlists', icon: 'playlist', label: 'nav.playlists' },
  { to: '/playlist?list=WL', icon: 'watchLaterOutline', label: 'nav.watchLater' },
  { to: '/playlist?list=LL', icon: 'likeOutline', label: 'nav.liked' },
];

export const exploreEntries: GuideEntry[] = [
  { to: '/?chip=music', icon: 'music', label: 'nav.music' },
  { to: '/?chip=gaming', icon: 'gamingOutline', label: 'nav.gaming' },
  { to: '/?chip=news', icon: 'news', label: 'nav.news' },
  { to: '/?chip=sports', icon: 'sportsOutline', label: 'nav.sports' },
  { to: '/?chip=live', icon: 'live', label: 'nav.live' },
  { to: '/?chip=learning', icon: 'learningOutline', label: 'nav.learning' },
];

export const miniEntries: GuideEntry[] = [
  ...mainEntries,
  { to: '/feed/you', icon: 'youOutline', label: 'nav.you' },
];
