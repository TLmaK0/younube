import type { SearchFilters } from '../../../server/src/types';
import type { TextKey } from './i18n';

// The "Filtros de búsqueda" dialog of youtube.com (es-ES, measured 2026-11-22): five columns,
// in this order. A filter lives in the URL under the same name the API takes, so reload and
// back keep it. `fallback` is the option shown as chosen when the filter is not set.
export type FilterKey = keyof SearchFilters;

export interface FilterGroup {
  key: FilterKey;
  values: string[];
  multi?: boolean;
  fallback?: string;
}

export const filterGroups: FilterGroup[] = [
  { key: 'type', values: ['video', 'shorts', 'channel', 'playlist', 'movie'] },
  { key: 'duration', values: ['under_three_mins', 'three_to_twenty_mins', 'over_twenty_mins'] },
  { key: 'upload_date', values: ['today', 'week', 'month', 'year'] },
  {
    key: 'features',
    multi: true,
    values: [
      'live',
      '4k',
      'hd',
      'subtitles',
      'creative_commons',
      '360',
      'vr180',
      '3d',
      'hdr',
      'location',
      'purchased',
    ],
  },
  { key: 'prioritize', values: ['relevance', 'popularity'], fallback: 'relevance' },
];

export const groupTitle = (key: FilterKey) => `filters.${key}` as TextKey;
export const optionLabel = (key: FilterKey, value: string) => `filters.${key}.${value}` as TextKey;

export interface SearchState {
  filters: SearchFilters;
  /** "No visto": hide what the local history holds; client-side, YouTube's is per account */
  unwatched: boolean;
}

const groupOf = (key: FilterKey) => filterGroups.find((g) => g.key === key) as FilterGroup;
const valuesOf = (filters: SearchFilters, key: FilterKey): string[] => [filters[key] ?? []].flat();

function withValues(filters: SearchFilters, group: FilterGroup, values: string[]): SearchFilters {
  const rest = Object.entries(filters).filter(([key]) => key !== group.key);
  if (values.length) rest.push([group.key, group.multi ? values : values[0]]);
  return Object.fromEntries(rest) as SearchFilters;
}

export function readSearch(params: URLSearchParams): SearchState {
  const filters = filterGroups.reduce((acc, group) => {
    const wanted = (params.get(group.key) ?? '').split(',');
    return withValues(
      acc,
      group,
      group.values.filter((v) => wanted.includes(v) && v !== group.fallback),
    );
  }, {} as SearchFilters);
  return { filters, unwatched: params.get('unwatched') === '1' };
}

/** The filters as query parameters, for the API and for our own URL. */
export function filterQuery(filters: SearchFilters): Record<string, string> {
  return Object.fromEntries(
    filterGroups.flatMap((g) => (filters[g.key] ? [[g.key, valuesOf(filters, g.key).join(',')]] : [])),
  );
}

export function resultsParams(q: string, state: SearchState): Record<string, string> {
  return { search_query: q, ...filterQuery(state.filters), ...(state.unwatched ? { unwatched: '1' } : {}) };
}

export function isOn(filters: SearchFilters, key: FilterKey, value: string): boolean {
  const values = valuesOf(filters, key);
  return values.includes(value) || (!values.length && groupOf(key).fallback === value);
}

/** One click on an option: choose it, or drop it when it was chosen (YouTube's dialog). */
export function toggle(filters: SearchFilters, key: FilterKey, value: string): SearchFilters {
  const group = groupOf(key);
  const current = valuesOf(filters, key);
  if (value === group.fallback) return withValues(filters, group, []);
  if (current.includes(value))
    return withValues(
      filters,
      group,
      current.filter((v) => v !== value),
    );
  return withValues(filters, group, group.multi ? [...current, value] : [value]);
}
