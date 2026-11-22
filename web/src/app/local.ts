import { useSyncExternalStore } from 'react';
import type { VideoCard } from '../../../server/src/types';
import type { TextKey } from '../lib/i18n';
import { isVideoList } from '../lib/localQueue';
import { isStringList, localStore, type LocalStore } from '../lib/localStore';
import type { Store } from '../lib/prefs';

// Merely touching localStorage throws where site data is blocked: then nothing is kept.
export function browserStorage(): Store | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

const kept = browserStorage;
export const searchHistory = localStore<string[]>('searchHistory', [], isStringList, kept);
export const localQueue = localStore<VideoCard[]>('queue', [], isVideoList, kept);
export const hiddenVideos = localStore<string[]>('hidden', [], isStringList, kept);

// A short-lived confirmation at the bottom-left ("Se ha añadido a la cola"), never persisted.
export interface Notice {
  text: TextKey;
  undo?: () => void;
  at: number;
}
const isNotice = (v: unknown): v is Notice | null => v === null;
export const notices = localStore<Notice | null>('notice', null, isNotice, () => undefined);
export const notify = (text: TextKey, undo?: () => void) => notices.set({ text, undo, at: Date.now() });

export function useLocal<T>(store: LocalStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get);
}
