import type { Card, Page } from './types.js';
import { ContinuationStore } from './continuations.js';
import { badRequest, expired } from './errors.js';
import { toCards } from './yt/cards.js';
import { youtube } from './yt/client.js';

export type SearchKind = 'all' | 'video' | 'shorts' | 'channel' | 'playlist' | 'live';

interface Continuable {
  results?: unknown[];
  has_continuation?: boolean;
  getContinuation(): Promise<Continuable>;
}

const store = new ContinuationStore<Continuable>();
const kinds: SearchKind[] = ['all', 'video', 'shorts', 'channel', 'playlist', 'live'];

export function parseKind(raw: unknown): SearchKind {
  return kinds.includes(raw as SearchKind) ? (raw as SearchKind) : 'all';
}

export function toPage(result: Continuable): Page<Card> {
  const items = toCards([...(result.results ?? [])]);
  return { items, continuation: result.has_continuation ? store.put(result) : undefined };
}

function filters(kind: SearchKind): Record<string, unknown> {
  if (kind === 'live') return { type: 'video', features: ['live'] };
  return kind === 'all' ? {} : { type: kind };
}

export async function search(query: string, kind: SearchKind, restricted = false): Promise<Page<Card>> {
  if (!query.trim()) throw badRequest();
  const yt = await youtube(restricted);
  return toPage((await yt.search(query, filters(kind))) as unknown as Continuable);
}

export async function more(token: string): Promise<Page<Card>> {
  const previous = store.take(token);
  if (!previous) throw expired();
  return toPage(await previous.getContinuation());
}

// Restricted Mode travels as `restricted=1` on every listing that honours it.
export const isRestricted = (raw: unknown): boolean => raw === '1';

export async function suggest(query: string): Promise<string[]> {
  if (!query.trim()) return [];
  return (await youtube()).getSearchSuggestions(query);
}
