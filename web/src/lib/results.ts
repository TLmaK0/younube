import type { Card, ShortCard } from '../../../server/src/types';

export type Block =
  | { kind: 'card'; card: Exclude<Card, ShortCard> }
  | { kind: 'shorts'; shorts: ShortCard[] };

// YouTube shows consecutive shorts as one shelf inside a results list.
export function groupShorts(cards: Card[]): Block[] {
  const blocks: Block[] = [];
  for (const card of cards) {
    const last = blocks[blocks.length - 1];
    if (card.kind !== 'short') blocks.push({ kind: 'card', card });
    else if (last?.kind === 'shorts') last.shorts.push(card);
    else blocks.push({ kind: 'shorts', shorts: [card] });
  }
  return blocks;
}

// A Mix ("RD" + the seed video's id) has no playlist page on InnerTube (/api/playlist answers
// not_found, measured 2026-11-22); YouTube opens it on the watch page of its seed video.
export function playlistHref(id: string): string {
  const mix = /^RD([\w-]{11})$/.exec(id);
  return mix ? `/watch?v=${mix[1]}` : `/playlist?list=${id}`;
}
