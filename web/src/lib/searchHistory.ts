// YouTube's search history in the suggestions dropdown: newest first, no duplicates, a bounded list.
const LIMIT = 50;
const SHOWN = 13;

export interface SuggestionItem {
  text: string;
  history: boolean;
}

export function remember(history: string[], query: string): string[] {
  const q = query.trim();
  if (!q) return history;
  return [q, ...history.filter((h) => h !== q)].slice(0, LIMIT);
}

export function forget(history: string[], query: string): string[] {
  return history.filter((h) => h !== query);
}

// History entries that start with what is typed come first (with a clock), then the suggestions
// that are not already there. An empty box shows the history alone.
export function mergeSuggestions(history: string[], suggestions: string[], query: string): SuggestionItem[] {
  const q = query.trim().toLowerCase();
  const past = history.filter((h) => h.toLowerCase().startsWith(q)).slice(0, q ? 3 : SHOWN);
  const fresh = q ? suggestions.filter((s) => !past.includes(s)) : [];
  return [
    ...past.map((text) => ({ text, history: true })),
    ...fresh.map((text) => ({ text, history: false })),
  ].slice(0, SHOWN);
}
