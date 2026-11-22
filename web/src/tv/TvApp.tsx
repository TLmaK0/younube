import { useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useT } from '../app/context';
import { LibraryToast } from '../components/library/LibraryToast';
import { UI_PREF } from '../lib/tvAgent';
import { write } from '../lib/prefs';
import { TvRail } from './TvRail';
import { TvChannel } from './pages/TvChannel';
import { TvHome } from './pages/TvHome';
import { TvHistory, TvSubscriptions, TvWatchLater } from './pages/TvLibrary';
import { TvSearch } from './pages/TvSearch';
import { TvSettings } from './pages/TvSettings';
import { TvWatch } from './pages/TvWatch';
import { useFocusRestore, useSpatialNav } from './useSpatialNav';
import '../styles/tv.css';
import '../styles/tv-cards.css';
import '../styles/tv-pages.css';
import '../styles/tv-watch.css';

const store = typeof localStorage === 'undefined' ? undefined : localStorage;

// 1rem is 16px of a 1920px-wide screen at any resolution the TV's WebView reports.
function useTvMode() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add('tv-mode');
    write(store, UI_PREF, 'tv');
    return () => html.classList.remove('tv-mode');
  }, []);
}

function NotFound() {
  const t = useT();
  return <p className="tv-empty">{t('page.notFound')}</p>;
}

const pages: [string, JSX.Element][] = [
  ['', <TvHome />],
  ['search', <TvSearch />],
  ['subscriptions', <TvSubscriptions />],
  ['history', <TvHistory />],
  ['watch-later', <TvWatchLater />],
  ['settings', <TvSettings />],
  ['watch', <TvWatch />],
  ['channel/:id', <TvChannel />],
  ['*', <NotFound />],
];

const tvRoutes = (
  <Routes>
    {pages.map(([path, element]) => (
      <Route key={path} path={path} element={element} />
    ))}
  </Routes>
);

// The 10-foot interface: its own layout (a left rail, no masthead), driven only by the D-pad.
export function TvApp() {
  const root = useRef<HTMLDivElement>(null);
  const watching = useLocation().pathname.startsWith('/tv/watch');
  useTvMode();
  useSpatialNav(root);
  useFocusRestore(root);
  return (
    <div className={`tv${watching ? ' tv-watching' : ''}`} ref={root} data-testid="tv">
      {!watching && <TvRail />}
      <main className="tv-main">{tvRoutes}</main>
      <LibraryToast />
    </div>
  );
}
