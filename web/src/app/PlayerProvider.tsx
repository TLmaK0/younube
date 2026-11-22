import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { HostedPlayer } from '../components/player/HostedPlayer';
import { Miniplayer } from '../components/player/Miniplayer';
import { sameTarget, type Target } from '../lib/playerTargets';
import { readFlag, write } from '../lib/prefs';
import { PlayerContext, type PlayerSession } from './playerSession';
import { usePlayerHost } from './usePlayerHost';

const store = typeof localStorage === 'undefined' ? undefined : localStorage;
const keep = (next?: Target) => (prev?: Target) => (sameTarget(prev, next) ? prev : next);

function useSessionState(dock: PlayerSession['dock']): PlayerSession {
  const [current, setCurrent] = useState<Target>();
  const [next, setNextState] = useState<Target>();
  const [theater, setTheater] = useState(false);
  const [autoplay, setAutoplayState] = useState(() => readFlag(store, 'autoplay', true));
  const start = useCallback((t: Target) => setCurrent(keep(t)), []);
  const close = useCallback(() => setCurrent(undefined), []);
  const setNext = useCallback((t?: Target) => setNextState(keep(t)), []);
  const toggleTheater = useCallback(() => setTheater((on) => !on), []);
  const setAutoplay = useCallback(
    (on: boolean) => (write(store, 'autoplay', on ? '1' : '0'), setAutoplayState(on)),
    [],
  );
  return useMemo(
    () => ({ current, next, theater, autoplay, start, close, setNext, toggleTheater, setAutoplay, dock }),
    [current, next, theater, autoplay, start, close, setNext, toggleTheater, setAutoplay, dock],
  );
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { host, dock, park } = usePlayerHost();
  const session = useSessionState(dock);
  const onWatch = useLocation().pathname === '/watch';
  const mini = !!session.current && !onWatch;
  return (
    <PlayerContext.Provider value={session}>
      {children}
      <Miniplayer open={mini} park={park} />
      {createPortal(<HostedPlayer mini={mini} />, host)}
    </PlayerContext.Provider>
  );
}
