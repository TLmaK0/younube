import { describe, expect, it } from 'vitest';
import type { Card } from '../../server/src/types';
import { es } from '../src/i18n/es';
import { activeChip, chipState, searchChips, unwatchedOnly } from '../src/lib/searchChips';
import {
  filterGroups,
  filterQuery,
  groupTitle,
  isOn,
  optionLabel,
  readSearch,
  resultsParams,
  toggle,
} from '../src/lib/searchFilters';

const read = (qs: string) => readSearch(new URLSearchParams(qs));

describe('search filters in the URL', () => {
  it('reads only known values, in the dialog order, and drops the default priority', () => {
    expect(
      read('type=channel&duration=forever&features=hd,evil,4k&prioritize=relevance&upload_date=month'),
    ).toEqual({
      filters: { type: 'channel', upload_date: 'month', features: ['4k', 'hd'] },
      unwatched: false,
    });
    expect(read('unwatched=1&prioritize=popularity')).toEqual({
      filters: { prioritize: 'popularity' },
      unwatched: true,
    });
  });

  it('writes the same names back, for our URL and for the API', () => {
    const state = read('duration=over_twenty_mins&upload_date=month&unwatched=1');
    expect(resultsParams('lofi', state)).toEqual({
      search_query: 'lofi',
      duration: 'over_twenty_mins',
      upload_date: 'month',
      unwatched: '1',
    });
    expect(resultsParams('x', read(''))).toEqual({ search_query: 'x' });
    expect(filterQuery({ features: ['live', 'hd'] })).toEqual({ features: 'live,hd' });
  });

  it('toggles one option per click, as YouTube dialog does', () => {
    expect(toggle({}, 'upload_date', 'month')).toEqual({ upload_date: 'month' });
    expect(toggle({ upload_date: 'month' }, 'upload_date', 'week')).toEqual({ upload_date: 'week' });
    expect(toggle({ upload_date: 'month' }, 'upload_date', 'month')).toEqual({});
    expect(toggle({ features: ['hd'] }, 'features', '4k')).toEqual({ features: ['hd', '4k'] });
    expect(toggle({ features: ['hd'] }, 'features', 'hd')).toEqual({});
    expect(toggle({ prioritize: 'popularity' }, 'prioritize', 'relevance')).toEqual({});
  });

  it('shows the default priority as chosen until another is', () => {
    expect(isOn({}, 'prioritize', 'relevance')).toBe(true);
    expect(isOn({ prioritize: 'popularity' }, 'prioritize', 'relevance')).toBe(false);
    expect(isOn({ features: ['hd'] }, 'features', 'hd')).toBe(true);
    expect(isOn({}, 'type', 'video')).toBe(false);
  });

  it('has a Spanish text for every column and option', () => {
    const keys = filterGroups.flatMap((g) => [
      groupTitle(g.key),
      ...g.values.map((v) => optionLabel(g.key, v)),
    ]);
    expect(keys.filter((k) => !(k in es))).toEqual([]);
  });
});

describe('search chips', () => {
  it('are YouTube set, each one a preset of the filters', () => {
    expect(searchChips.map(([, key]) => es[key])).toEqual([
      'Todo',
      'Shorts',
      'No visto',
      'Vídeos',
      'Subidas recientes',
      'En directo',
    ]);
    for (const [chip] of searchChips) expect(activeChip(chipState(chip))).toBe(chip);
  });

  it('light none when Filtros set something no chip stands for', () => {
    expect(activeChip(read('duration=over_twenty_mins'))).toBe('');
  });

  it('No visto hides the videos and shorts in history and keeps the rest', () => {
    const cards: Card[] = [
      { kind: 'video', id: 'a', title: 'a', thumbnail: '', live: false },
      { kind: 'short', id: 'b', title: 'b', thumbnail: '' },
      { kind: 'channel', id: 'a', name: 'c' },
      { kind: 'video', id: 'd', title: 'd', thumbnail: '', live: false },
    ];
    expect(unwatchedOnly(cards, [{ id: 'a' }, { id: 'b' }]).map((c) => `${c.kind}:${c.id}`)).toEqual([
      'channel:a',
      'video:d',
    ]);
    expect(unwatchedOnly(cards)).toHaveLength(4);
  });
});
