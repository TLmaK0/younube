import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../app/context';
import { Guide, MiniGuide } from './Guide';
import { LibraryToast } from './library/LibraryToast';
import { Masthead } from './Masthead';
import { NoticeToast } from './NoticeToast';

// The watch page, like YouTube's, never docks the guide: it only opens as a drawer, and any
// navigation closes a drawer (the watch page always, other pages below 1312px).
function useDrawerClosing(watch: boolean) {
  const { closeGuide } = useApp();
  const { pathname, search } = useLocation();
  useEffect(() => {
    if (watch || window.innerWidth < 1312) closeGuide();
  }, [pathname, search, watch, closeGuide]);
}

export function Layout({ children }: { children: ReactNode }) {
  const { guideOpen } = useApp();
  const watch = useLocation().pathname.startsWith('/watch');
  useDrawerClosing(watch);
  return (
    <div className={`app guide-${guideOpen ? 'open' : 'closed'} guide-${watch ? 'drawer' : 'docked'}`}>
      <Masthead />
      {guideOpen && <Guide />}
      {!watch && <MiniGuide />}
      <main className="page">{children}</main>
      <LibraryToast />
      <NoticeToast />
    </div>
  );
}
