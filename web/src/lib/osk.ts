// The on-screen keyboard of the TV search page: Android TV's IME is unreliable inside WebViews,
// so the query is typed with the D-pad on this grid, as in YouTube's TV app.
export type OskAction = 'space' | 'delete' | 'clear' | 'search';
export type OskKey = { char: string } | { action: OskAction };

const chars = (row: string): OskKey[] => [...row].map((char) => ({ char }));

export const layout: OskKey[][] = [
  chars('abcdefg'),
  chars('hijklmn'),
  chars('ñopqrst'),
  chars('uvwxyz-'),
  chars('1234567'),
  chars("890'.&?"),
  [{ action: 'space' }, { action: 'delete' }, { action: 'clear' }, { action: 'search' }],
];

export const MAX_QUERY = 100;

// One space between words, never a leading one.
const space = (query: string) => (query.trim() && !query.endsWith(' ') ? `${query} ` : query);

const actions: Record<OskAction, (query: string) => string> = {
  space,
  delete: (query) => query.slice(0, -1),
  clear: () => '',
  search: (query) => query,
};

/** The query after pressing `key`; "search" leaves it unchanged (the page submits it). */
export function press(query: string, key: OskKey): string {
  const next = 'char' in key ? query + key.char : actions[key.action](query);
  return next.slice(0, MAX_QUERY);
}

export const keyId = (key: OskKey): string => ('char' in key ? `key-${key.char}` : `key-${key.action}`);
