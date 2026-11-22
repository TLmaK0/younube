import type { Card, Page, ShortCard } from './types.js';
import { TtlCache } from './media/cache.js';
import { search } from './search.js';

const queries = ['shorts', 'shorts humor', 'shorts música', 'shorts deportes'];
const cache = new TtlCache<Page<Card>>(30 * 60_000);

// The Shorts feed: several shorts searches, interleaved and deduplicated, shorts only.
export function mixShorts(pages: Page<Card>[]): ShortCard[] {
  const seen = new Set<string>();
  const longest = Math.max(0, ...pages.map((p) => p.items.length));
  const all = Array.from({ length: longest }, (_, i) => pages.map((p) => p.items[i])).flat();
  return all.filter((c): c is ShortCard => c?.kind === 'short' && !seen.has(c.id) && !!seen.add(c.id));
}

export function shortsFeed(): Promise<Page<Card>> {
  return cache.get('shorts', async () => {
    const pages = await Promise.all(queries.map((q) => search(q, { type: 'shorts' })));
    return { items: mixShorts(pages), continuation: pages[0]?.continuation };
  });
}
