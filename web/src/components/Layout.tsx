import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../app/context';
import { Guide, MiniGuide } from './Guide';
import { Masthead } from './Masthead';

// The watch page, like YouTube's, never docks the guide: it only opens as a drawer.
export function Layout({ children }: { children: ReactNode }) {
  const { guideOpen } = useApp();
  const watch = useLocation().pathname.startsWith('/watch');
  const mode = watch ? 'drawer' : 'docked';
  return (
    <div className={`app guide-${guideOpen ? 'open' : 'closed'} guide-${mode}`}>
      <Masthead />
      {guideOpen && <Guide />}
      {!watch && <MiniGuide />}
      <main className="page">{children}</main>
    </div>
  );
}
