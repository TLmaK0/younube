import { Link, useLocation } from 'react-router-dom';
import { useApp, useT } from '../app/context';
import { exploreEntries, mainEntries, miniEntries, youEntries, type GuideEntry } from './guideEntries';
import { Icon } from './Icon';
import { filledOf } from './icons';
import { GuideSubscriptions } from './library/GuideSubscriptions';
import { Logo } from './Logo';

function isActive(entry: GuideEntry, path: string, search: string): boolean {
  return entry.to === path + search || (entry.to === '/' && path === '/' && !search);
}

function Entry({ entry, mini }: { entry: GuideEntry; mini?: boolean }) {
  const t = useT();
  const { pathname, search } = useLocation();
  const active = isActive(entry, pathname, search);
  return (
    <Link to={entry.to} className={`${mini ? 'mini-entry' : 'guide-entry'}${active ? ' active' : ''}`}>
      <Icon name={active ? filledOf(entry.icon) : entry.icon} />
      <span>{t(entry.label)}</span>
    </Link>
  );
}

function Section({ title, entries, to }: { title?: string; entries: GuideEntry[]; to?: string }) {
  return (
    <section className="guide-section">
      {title &&
        (to ? (
          <Link to={to} className="guide-title">
            {title} ›
          </Link>
        ) : (
          <h3 className="guide-title">{title}</h3>
        ))}
      {entries.map((e) => (
        <Entry key={e.to} entry={e} />
      ))}
    </section>
  );
}

function DrawerHead() {
  const t = useT();
  const { closeGuide } = useApp();
  return (
    <div className="guide-drawer-head">
      <button className="icon-btn" aria-label={t('nav.menu')} onClick={closeGuide}>
        <Icon name="menu" />
      </button>
      <Logo />
    </div>
  );
}

export function Guide() {
  const t = useT();
  const { closeGuide } = useApp();
  return (
    <>
      <div className="guide-scrim" onClick={closeGuide} />
      <nav className="guide" data-testid="guide" aria-label={t('nav.menu')}>
        <DrawerHead />
        <Section entries={mainEntries} />
        <Section title={t('nav.you')} to="/feed/you" entries={youEntries} />
        <GuideSubscriptions />
        <Section title={t('nav.explore')} entries={exploreEntries} />
        <p className="guide-footer">{t('nav.footer')}</p>
      </nav>
    </>
  );
}

export function MiniGuide() {
  return (
    <nav className="mini-guide" data-testid="mini-guide">
      {miniEntries.map((e) => (
        <Entry key={e.to} entry={e} mini />
      ))}
    </nav>
  );
}
