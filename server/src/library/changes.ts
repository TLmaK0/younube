import { randomUUID } from 'node:crypto';
import type { ChannelRef, Library, VideoCard } from '../types.js';

// Pure changes to the library: each takes the current state and returns the next one.
type Change = (lib: Library) => Library;

const HISTORY_MAX = 500;
const without = <T extends { id: string }>(list: T[], id: string) => list.filter((x) => x.id !== id);

export const subscribe =
  (c: ChannelRef): Change =>
  (lib) => ({ ...lib, subscriptions: [c, ...without(lib.subscriptions, c.id)] });
export const unsubscribe =
  (id: string): Change =>
  (lib) => ({ ...lib, subscriptions: without(lib.subscriptions, id) });

export const watched =
  (v: VideoCard, now: number): Change =>
  (lib) => ({
    ...lib,
    history: [{ ...v, watchedAt: now }, ...without(lib.history, v.id)].slice(0, HISTORY_MAX),
  });
export const forget =
  (id: string): Change =>
  (lib) => ({ ...lib, history: without(lib.history, id) });
export const clearHistory = (): Change => (lib) => ({ ...lib, history: [] });

export type ListName = 'watchLater' | 'liked';
export const addTo =
  (list: ListName, v: VideoCard): Change =>
  (lib) => ({ ...lib, [list]: [v, ...without(lib[list], v.id)] });
export const removeFrom =
  (list: ListName, id: string): Change =>
  (lib) => ({ ...lib, [list]: without(lib[list], id) });

export const createPlaylist =
  (title: string, id: string = randomUUID()): Change =>
  (lib) => ({ ...lib, playlists: [...lib.playlists, { id, title, videos: [] }] });
export const deletePlaylist =
  (id: string): Change =>
  (lib) => ({ ...lib, playlists: without(lib.playlists, id) });

export const addToPlaylist =
  (id: string, v: VideoCard): Change =>
  (lib) => ({
    ...lib,
    playlists: lib.playlists.map((p) =>
      p.id === id ? { ...p, videos: [...without(p.videos, v.id), v] } : p,
    ),
  });
export const removeFromPlaylist =
  (id: string, videoId: string): Change =>
  (lib) => ({
    ...lib,
    playlists: lib.playlists.map((p) => (p.id === id ? { ...p, videos: without(p.videos, videoId) } : p)),
  });
