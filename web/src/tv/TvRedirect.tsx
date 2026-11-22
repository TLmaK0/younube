import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { read } from '../lib/prefs';
import { UI_PREF, wantsTv } from '../lib/tvAgent';

const store = typeof localStorage === 'undefined' ? undefined : localStorage;

/** "/" on a TV (by user agent, or ?tv=1) opens the 10-foot interface instead of the desktop one. */
export function TvRedirect({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  if (pathname === '/' && wantsTv(navigator.userAgent, search, read(store, UI_PREF)))
    return <Navigate to="/tv" replace />;
  return <>{children}</>;
}
