import type { Card, CommentSort, VideoCard } from '../../../server/src/types';
import type { TextKey } from './i18n';

// The related column's chips, as youtube.com draws them over the watch-next list.
export type RelatedChip = 'all' | 'channel' | 'related' | 'recent';

export function relatedChips(hasHistory: boolean): RelatedChip[] {
  return hasHistory ? ['all', 'channel', 'related', 'recent'] : ['all', 'channel', 'related'];
}

export function videosOf(cards: Card[], current: string): VideoCard[] {
  return cards.filter((c): c is VideoCard => c.kind === 'video' && c.id !== current);
}

// "Relacionado": the watch-next list without the owner's own videos (those live under "De <canal>").
export function filterRelated(cards: VideoCard[], chip: RelatedChip, ownerId: string): VideoCard[] {
  return chip === 'related' ? cards.filter((c) => c.channel?.id !== ownerId) : cards;
}

export const SORTS: { key: CommentSort; title: TextKey; hint: TextKey }[] = [
  { key: 'top', title: 'watch.sortTop', hint: 'watch.sortTopHint' },
  { key: 'newest', title: 'watch.sortNewest', hint: 'watch.sortNewestHint' },
];

// "1 respuesta" / "663 respuestas": YouTube's own count text picks the form.
export function repliesKey(count: string): TextKey {
  return count.trim() === '1' ? 'watch.reply' : 'watch.replies';
}

// The collapsed description: its first `lines` lines, cut at `chars`, so "...más" can follow inline.
export function preview(text: string, lines = 3, chars = 260): { text: string; cut: boolean } {
  const head = text.split('\n').slice(0, lines).join('\n').trimEnd();
  const short = head.length > chars ? head.slice(0, chars).trimEnd() : head;
  return { text: short, cut: short.length < text.trimEnd().length };
}
