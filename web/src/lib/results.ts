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
