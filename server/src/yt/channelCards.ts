import type { Card, VideoCard } from '../types.js';
import { toCards } from './cards.js';
import { fromLockup } from './lockup.js';
import { at, isNode, list, text, type Node } from './nodes.js';

function metaRows(node: Node): string[][] {
  return list(at(node, 'metadata', 'metadata', 'metadata_rows'))
    .map((row) =>
      list(at(row, 'metadata_parts'))
        .map((part) => text(at(part, 'text')))
        .filter((t): t is string => !!t),
    )
    .filter((row) => row.length > 0);
}

// Channel pages lay a video lockup's metadata out in rows of their own (measured on @NASA,
// 2026-11-22): [[channel], [views, published]] on home shelves and [[views, published]] on the
// Vídeos tab, where search and home put [channel, views, published] in one row.
function withRows(card: VideoCard, rows: string[][]): VideoCard {
  const stats = rows.find((row) => row.length === 2);
  if (!stats) return card;
  const channel = rows[0] === stats ? undefined : card.channel;
  return { ...card, views: stats[0], published: stats[1], channel, snippet: undefined };
}

function channelLockup(node: Node): Card[] {
  const card = fromLockup(node);
  if (!card) return [];
  return [card.kind === 'video' ? withRows(card, metaRows(node)) : card];
}

export function channelCards(nodes: unknown[]): Card[] {
  return nodes.flatMap((n) => (isNode(n) && n.type === 'LockupView' ? channelLockup(n) : toCards([n])));
}
