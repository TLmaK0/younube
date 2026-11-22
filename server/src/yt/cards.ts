import type { Card } from '../types.js';
import { fromChannel, fromVideo } from './classic.js';
import { fromLockup } from './lockup.js';
import { isNode, list, type Node } from './nodes.js';
import { fromShortsLockup } from './shorts.js';

// A WHITELIST of node types. Everything else — AdSlot, PromotedSparklesWeb, SearchPyv, InFeedAdLayout,
// MovieOffer, any future ad format — is dropped by construction, which is the whole point of the app.
const mappers: Record<string, (node: Node) => Card[]> = {
  LockupView: (n) => [fromLockup(n)].filter(isCard),
  Video: (n) => [fromVideo(n)].filter(isCard),
  CompactVideo: (n) => [fromVideo(n)].filter(isCard),
  Channel: (n) => [fromChannel(n)].filter(isCard),
  ShortsLockupView: (n) => [fromShortsLockup(n)].filter(isCard),
  GridShelfView: (n) => toCards(list(n.contents)),
  ReelShelf: (n) => toCards(list(n.items)),
  RichItem: (n) => toCards([n.content]),
  RichShelf: (n) => toCards(list(n.contents)),
  RichSection: (n) => toCards([n.content]),
  ItemSection: (n) => toCards(list(n.contents)),
};

function isCard(card: Card | undefined): card is Card {
  return card !== undefined;
}

export function toCards(nodes: unknown[]): Card[] {
  return nodes.filter(isNode).flatMap((node) => mappers[String(node.type)]?.(node) ?? []);
}
