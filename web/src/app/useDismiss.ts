import { useEffect, type RefObject } from 'react';

export function useEscape(close: () => void): void {
  useEffect(() => {
    const key = (e: KeyboardEvent) => void (e.key === 'Escape' && close());
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [close]);
}

// A popup closes on a press outside the elements it owns, and on Escape, as YouTube's menus do.
export function useDismiss(close: () => void, ...owners: RefObject<HTMLElement>[]): void {
  useEscape(close);
  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (!owners.some((r) => r.current?.contains(e.target as Node))) close();
    };
    document.addEventListener('mousedown', down);
    return () => document.removeEventListener('mousedown', down);
  });
}
