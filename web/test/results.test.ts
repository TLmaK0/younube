import { describe, expect, it } from 'vitest';
import type { Card } from '../../server/src/types';
import { groupShorts } from '../src/lib/results';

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
