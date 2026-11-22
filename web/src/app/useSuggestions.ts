import { useEffect, useState } from 'react';
import { suggestions } from '../lib/endpoints';

// Suggestions for what is being typed, 150ms after the last keystroke. A failed lookup shows no
// dropdown: suggestions are a convenience on top of a search box that still works without them.
export function useSuggestions(query: string, active: boolean): string[] {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    if (!active || !query.trim()) return setList([]);
    let live = true;
    const timer = setTimeout(() => {
      suggestions(query).then(
        (s) => live && setList(s.slice(0, 12)),
        () => live && setList([]),
      );
    }, 150);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [query, active]);
  return list;
}
