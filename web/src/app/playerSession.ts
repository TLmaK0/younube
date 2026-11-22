import { createContext, useContext } from 'react';
import type { Target } from '../lib/playerTargets';

// One player for the whole app (issue #27): it lives above the routes so that leaving the watch
// page keeps the same <video> playing in the miniplayer. The watch page only lends it a slot.
export interface PlayerSession {
  current?: Target;
  next?: Target;
  theater: boolean;
  autoplay: boolean;
  start(target: Target): void;
  close(): void;
  setNext(target?: Target): void;
  toggleTheater(): void;
  setAutoplay(on: boolean): void;
  /** ref callback for the watch page's player slot */
  dock(slot: HTMLElement | null): void;
}

export const PlayerContext = createContext<PlayerSession | null>(null);

export function usePlayerSession(): PlayerSession {
  const session = useContext(PlayerContext);
  if (!session) throw new Error('usePlayerSession outside PlayerProvider');
  return session;
}
