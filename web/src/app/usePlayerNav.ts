import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { leaveWatch, watchUrl, type Target } from '../lib/playerTargets';
import { usePlayerSession } from './playerSession';

// Where the player sends the user: inside the miniplayer the next video plays in place; on the
// watch page it is a navigation. `i` toggles between the two, like YouTube.
export function usePlayerNav(mini: boolean) {
  const navigate = useNavigate();
  const { current, start, close } = usePlayerSession();
  return useMemo(() => {
    const expand = () => current && navigate(watchUrl(current));
    const leave = () => {
      const to = leaveWatch(window.history.state);
      return to === -1 ? navigate(-1) : navigate(to);
    };
    return {
      go: (t: Target) => (mini ? start(t) : navigate(watchUrl(t))),
      expand,
      close,
      miniplayer: mini ? expand : leave,
    };
  }, [mini, current, start, close, navigate]);
}

export type PlayerNav = ReturnType<typeof usePlayerNav>;
