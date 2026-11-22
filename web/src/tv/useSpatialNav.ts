import { useEffect, useLayoutEffect, type RefObject } from 'react';
import { useLocation, useNavigate, type NavigateFunction } from 'react-router-dom';
import { isDirection, tvKey, type TvKey } from '../lib/tvKeys';
import { focusedIn, focusOn, memory, move, pageKey, startOf } from './focus';

// Back walks the app's own history; at the first page it goes home, and at home it answers
// false so the Android TV app can close itself.
function goBack(navigate: NavigateFunction): boolean {
  const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
  if (idx > 0) return navigate(-1), true;
  if (window.location.pathname !== '/tv') return navigate('/tv', { replace: true }), true;
  return false;
}

function act(root: HTMLElement, key: TvKey, navigate: NavigateFunction): boolean {
  if (isDirection(key)) return move(root, key), true;
  if (key === 'back') return goBack(navigate);
  const current = key === 'ok' && focusedIn(root);
  return current ? (current.click(), true) : false;
}

/** The D-pad drives focus inside `root`: arrows move it, OK presses, Back goes back. */
export function useSpatialNav(root: RefObject<HTMLElement>): void {
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = tvKey(e.key);
      if (e.defaultPrevented || !key || !root.current) return;
      if (act(root.current, key, navigate)) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.clearplayBack = () => goBack(navigate);
    return () => {
      window.removeEventListener('keydown', onKey);
      delete window.clearplayBack;
    };
  }, [root, navigate]);
}

function useRemember(root: RefObject<HTMLElement>): void {
  useEffect(() => {
    const el = root.current;
    const onFocus = (e: FocusEvent) => {
      const id = e.target instanceof HTMLElement && e.target.dataset.tvId;
      if (id) memory.remember(pageKey(), id);
    };
    el?.addEventListener('focusin', onFocus);
    return () => el?.removeEventListener('focusin', onFocus);
  }, [root]);
}

/**
 * Each page gets focus back where it was left (or on its chosen first element), as soon as that
 * element exists: rows load asynchronously, so it waits for the DOM until the user moves first.
 */
export function useFocusRestore(root: RefObject<HTMLElement>): void {
  const { key } = useLocation();
  useRemember(root);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const remembered = memory.recall(pageKey());
    const attempt = () => {
      const target = startOf(el, remembered);
      return target ? (focusOn(target), true) : false;
    };
    if (attempt()) return;
    const observer = new MutationObserver(() => attempt() && stop());
    const stop = () => (observer.disconnect(), window.removeEventListener('keydown', stop, true));
    observer.observe(el, { childList: true, subtree: true });
    window.addEventListener('keydown', stop, true);
    return stop;
  }, [root, key]);
}
