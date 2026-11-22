import { useCallback, useEffect, useRef, useState } from 'react';
import { reasonOf, type FailureReason } from '../lib/api';

export interface Paged<T> {
  items: T[];
  loading: boolean;
  failure?: FailureReason;
  done: boolean;
  more: () => void;
}

interface Page<T> {
  items: T[];
  continuation?: string;
}

interface State<T> {
  items: T[];
  token?: string;
  loading: boolean;
  failure?: FailureReason;
  done: boolean;
}

const initial = { items: [], loading: true, done: false };

function apply<T>(page: Page<T>) {
  return (s: State<T>): State<T> => ({
    items: [...s.items, ...page.items],
    token: page.continuation,
    loading: false,
    done: !page.continuation,
  });
}

function useLoader<T>(setState: (f: (s: State<T>) => State<T>) => void) {
  const run = useRef(0);
  return useCallback(
    (fetchPage: () => Promise<Page<T>>, reset: boolean) => {
      const id = reset ? ++run.current : run.current;
      const current = () => id === run.current;
      setState((s) => ({ ...s, items: reset ? [] : s.items, loading: true, failure: undefined }));
      fetchPage().then(
        (p) => current() && setState(apply(p)),
        (err: unknown) => current() && setState((s) => ({ ...s, loading: false, failure: reasonOf(err) })),
      );
    },
    [setState],
  );
}

// A list that grows page by page through opaque continuation tokens.
export function usePaged<T>(
  first: () => Promise<Page<T>>,
  next: (token: string) => Promise<Page<T>>,
  key: string,
): Paged<T> {
  const [state, setState] = useState<State<T>>(initial);
  const load = useLoader<T>(setState);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => load(first, true), [key]);
  const { loading, token } = state;
  const more = useCallback(() => {
    if (!loading && token) load(() => next(token), false);
  }, [loading, token, load, next]);
  return { items: state.items, loading, failure: state.failure, done: state.done, more };
}
