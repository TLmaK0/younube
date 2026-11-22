import { useCallback, useEffect, useState } from 'react';
import { reasonOf, type FailureReason } from '../lib/api';

export type Async<T> =
  | { state: 'loading' }
  | { state: 'failed'; reason: FailureReason; retry: () => void }
  | { state: 'ready'; data: T };

// Loads `load()` whenever `key` changes; a failure keeps its reason and a retry.
export function useAsync<T>(load: () => Promise<T>, key: string): Async<T> {
  const [result, setResult] = useState<Async<T>>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  useEffect(() => {
    let live = true;
    setResult({ state: 'loading' });
    load().then(
      (data) => live && setResult({ state: 'ready', data }),
      (err: unknown) => live && setResult({ state: 'failed', reason: reasonOf(err), retry }),
    );
    return () => void (live = false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);
  return result;
}
