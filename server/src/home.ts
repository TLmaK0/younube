import type { Card, Page, SearchFilters, VideoCard } from './types.js';
import { search } from './search.js';
import { TtlCache } from './media/cache.js';

export type Chip = 'all' | 'music' | 'gaming' | 'news' | 'sports' | 'live' | 'learning';

// Logged-out YouTube shows an empty home; ours is built from searches per topic, in Spanish as
// the reference captures. Several queries per chip, interleaved, so one topic is not one channel.
const queries: Record<Chip, string[]> = {
  all: ['música novedades', 'tendencias', 'videojuegos', 'noticias de hoy', 'humor'],
  music: ['música novedades', 'videoclip oficial', 'música en directo'],
  gaming: ['videojuegos', 'gameplay español', 'análisis videojuego'],
  news: ['noticias de hoy', 'telediario', 'última hora'],
  sports: ['deportes resumen', 'fútbol goles', 'baloncesto resumen'],
  live: ['en directo ahora'],
  learning: ['documental', 'aprender ciencia', 'curso tutorial'],
};

const chips = Object.keys(queries) as Chip[];
const cache = new TtlCache<Page<Card>>(30 * 60_000);

export const parseChip = (raw: unknown): Chip => (chips.includes(raw as Chip) ? (raw as Chip) : 'all');

function transpose(lists: Card[][]): Card[] {
  const longest = Math.max(0, ...lists.map((l) => l.length));
  return Array.from({ length: longest }, (_, i) => lists.map((l) => l[i]))
    .flat()
    .filter((c): c is Card => !!c);
}

// Round-robin over lists, dropping duplicates and anything that is not a video with a duration
// (shorts and channels stay out of the home grid, as on YouTube's own).
export function interleave(lists: Card[][], live: boolean): VideoCard[] {
  const seen = new Set<string>();
  const keep = (c: Card): c is VideoCard =>
    c.kind === 'video' && (live || !!c.duration) && !seen.has(c.id) && !!seen.add(c.id);
  return transpose(lists).filter(keep);
}

export function home(chip: Chip, restricted = false): Promise<Page<Card>> {
  return cache.get(`${chip}|${restricted}`, async () => {
    const filters: SearchFilters =
      chip === 'live' ? { type: 'video', features: ['live'] } : { type: 'video' };
    const pages = await Promise.all(queries[chip].map((q) => search(q, filters, restricted)));
    return {
      items: interleave(
        pages.map((p) => p.items),
        chip === 'live',
      ),
      continuation: pages[0]?.continuation,
    };
  });
}
