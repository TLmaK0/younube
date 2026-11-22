import { createContext, useContext } from 'react';
import type { Library } from '../../../server/src/types';
import type { FailureReason } from '../lib/api';
import type { libraryApi } from '../lib/library';

type Api = typeof libraryApi;
export type Actions = { [K in Exclude<keyof Api, 'read'>]: (...args: Parameters<Api[K]>) => void };

export interface LibraryState {
  library?: Library;
  failure?: FailureReason;
  act: Actions;
  dismiss: () => void;
}

export const LibraryContext = createContext<LibraryState | null>(null);

export function useLibrary(): LibraryState {
  const state = useContext(LibraryContext);
  if (!state) throw new Error('useLibrary outside LibraryProvider');
  return state;
}
