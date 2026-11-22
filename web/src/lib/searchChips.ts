import type { Card } from '../../../server/src/types';
import type { TextKey } from './i18n';
import { filterQuery, type SearchState } from './searchFilters';

// YouTube's chip set on a results page (es-ES, measured 2026-11-22). Each chip is a preset of
// the same filters the "Filtros" dialog sets; Canales and Listas live in Filtros -> Tipo.
export type ChipKey = 'all' | 'shorts' | 'unwatched' | 'video' | 'recent' | 'live';

export const searchChips: [ChipKey, TextKey][] = [
  ['all', 'search.all'],
  ['shorts', 'search.shorts'],
  ['unwatched', 'search.unwatched'],
  ['video', 'search.videos'],
  ['recent', 'search.recent'],
  ['live', 'search.live'],
];

const presets: Record<ChipKey, SearchState> = {
  all: { filters: {}, unwatched: false },
  shorts: { filters: { type: 'shorts' }, unwatched: false },
  unwatched: { filters: {}, unwatched: true },
  video: { filters: { type: 'video' }, unwatched: false },
  recent: { filters: { upload_date: 'week' }, unwatched: false },
  live: { filters: { features: ['live'] }, unwatched: false },
};

export const chipState = (chip: ChipKey): SearchState => presets[chip];

const canonical = (s: SearchState) => JSON.stringify([filterQuery(s.filters), s.unwatched]);

/** The chip that matches the current filters exactly, or none ('') when Filtros set others. */
export function activeChip(state: SearchState): ChipKey | '' {
  const found = searchChips.find(([chip]) => canonical(presets[chip]) === canonical(state));
  return found ? found[0] : '';
}

/** "No visto": drop the videos and shorts the local history holds. */
export function unwatchedOnly(cards: Card[], history: { id: string }[] = []): Card[] {
  const seen = new Set(history.map((h) => h.id));
  return cards.filter((c) => !(c.kind === 'video' || c.kind === 'short') || !seen.has(c.id));
}
