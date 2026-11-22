import type { ChannelAbout, ChannelSort, ChannelTab } from '../../../server/src/types';

// The view a channel URL asks for: one of its tabs, or a search inside it (?query=).
export type ChannelView = ChannelTab | 'search';

const allTabs: ChannelTab[] = ['home', 'videos', 'shorts', 'live', 'podcasts', 'playlists', 'posts'];
const sorts: ChannelSort[] = ['latest', 'popular', 'oldest'];

export function viewOf(params: URLSearchParams): ChannelView {
  if (params.get('query')) return 'search';
  const tab = params.get('tab') as ChannelTab;
  return allTabs.includes(tab) ? tab : 'home';
}

export function sortOf(params: URLSearchParams): ChannelSort {
  const sort = params.get('sort') as ChannelSort;
  return sorts.includes(sort) ? sort : 'latest';
}

// The tabs to draw: the ones the channel has (YouTube hides the rest), or the classic five.
export const tabsToShow = (tabs: ChannelTab[] | undefined): ChannelTab[] =>
  tabs?.length ? tabs : allTabs.slice(0, 6).filter((t) => t !== 'podcasts');

// "nasa.gov y 5 enlaces más": the first link, and how many more the About dialog holds.
export function linksLine(
  about: ChannelAbout | undefined,
): { label: string; url: string; more: number } | undefined {
  const head = about?.links[0];
  return head && { label: head.label, url: head.url, more: (about?.links.length ?? 1) - 1 };
}

// The next scroll position of a shelf row: one visible width per click, clamped to the ends.
export function rowScroll(left: number, visible: number, total: number, dir: 1 | -1): number {
  return Math.max(0, Math.min(total - visible, left + dir * visible));
}

export function rowEnds(left: number, visible: number, total: number): { start: boolean; end: boolean } {
  return { start: left <= 1, end: left + visible >= total - 1 };
}

export type AboutGlyph = 'globe' | 'person' | 'videos' | 'trending' | 'info' | 'place';

// The "Más información" rows of the About dialog, in YouTube's order, skipping what is unknown.
export function aboutRows(about: ChannelAbout): [AboutGlyph, string][] {
  const rows: [AboutGlyph, string | undefined][] = [
    ['globe', about.url?.replace(/^https?:\/\//, '')],
    ['person', about.subscribers],
    ['videos', about.videos],
    ['trending', about.views],
    ['info', about.joined],
    ['place', about.country],
  ];
  return rows.filter((r): r is [AboutGlyph, string] => !!r[1]);
}
