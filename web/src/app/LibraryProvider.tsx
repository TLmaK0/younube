import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Library } from '../../../server/src/types';
import { reasonOf, type FailureReason } from '../lib/api';
import { libraryApi } from '../lib/library';
import { LibraryContext, type Actions } from './library';

type Writer = (...args: never[]) => Promise<Library>;

// Loads the library once and turns every write into an action whose failure is SHOWN: a write that
// fails sets a reason the toast renders, it never looks like nothing happened.
function useActions(setLibrary: (l: Library) => void, setFailure: (f: FailureReason) => void): Actions {
  return useMemo(() => {
    const wrap =
      (fn: Writer) =>
      (...args: never[]) =>
        void fn(...args).then(setLibrary, (err: unknown) =>
          setFailure(reasonOf(err) === 'network' ? 'network' : 'write'),
        );
    const entries = Object.entries(libraryApi).filter(([k]) => k !== 'read');
    return Object.fromEntries(entries.map(([k, fn]) => [k, wrap(fn as Writer)])) as unknown as Actions;
  }, [setLibrary, setFailure]);
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [library, setLibrary] = useState<Library>();
  const [failure, setFailure] = useState<FailureReason>();
  useEffect(() => void libraryApi.read().then(setLibrary, (e: unknown) => setFailure(reasonOf(e))), []);
  const act = useActions(setLibrary, setFailure);
  const dismiss = useCallback(() => setFailure(undefined), []);
  const value = useMemo(() => ({ library, failure, act, dismiss }), [library, failure, act, dismiss]);
  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}
