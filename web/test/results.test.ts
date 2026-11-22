import { describe, expect, it } from 'vitest';
import type { Card } from '../../server/src/types';
import { groupShorts, playlistHref } from '../src/lib/results';

const v = (id: string): Card => ({ kind: 'video', id, title: id, thumbnail: '', live: false });
const s = (id: string): Card => ({ kind: 'short', id, title: id, thumbnail: '' });

describe('groupShorts', () => {
  it('folds consecutive shorts into one shelf and keeps the rest in order', () => {
    const blocks = groupShorts([v('a'), s('1'), s('2'), v('b'), s('3')]);
    expect(blocks.map((b) => (b.kind === 'card' ? b.card.id : b.shorts.map((x) => x.id).join('+')))).toEqual([
      'a',
      '1+2',
      'b',
      '3',
    ]);
  });
});

describe('playlistHref', () => {
  it('opens a Mix on its seed video and any other list on the playlist page', () => {
    expect(playlistHref('RDn61ULEU7CO0')).toBe('/watch?v=n61ULEU7CO0');
    expect(playlistHref('PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG')).toBe(
      '/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG',
    );
  });
});
