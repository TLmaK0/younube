import { useCallback, useEffect, useState, type RefObject } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { remember } from '../lib/searchHistory';
import { searchHistory } from './local';

// Every search, typed, picked or spoken, lands in the results page and in the local history.
export function useSearchGo(): (q: string) => void {
  const navigate = useNavigate();
  return useCallback(
    (q: string) => {
      if (!q.trim()) return;
      searchHistory.update((h) => remember(h, q));
      navigate(`/results?search_query=${encodeURIComponent(q.trim())}`);
    },
    [navigate],
  );
}

export function useQuery() {
  const search = useSearchGo();
  const current = useSearchParams()[0].get('search_query') ?? '';
  const [query, setQuery] = useState(current);
  const [focused, setFocused] = useState(false);
  useEffect(() => setQuery(current), [current]);
  const go = (q: string) => (setFocused(false), search(q));
  return { query, setQuery, focused, setFocused, go };
}

function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

// YouTube's "/" shortcut: jump to the search box from anywhere but another field.
export function useSlashFocus(input: RefObject<HTMLInputElement>): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || typing(e.target)) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [input]);
}
