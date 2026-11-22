import { NavLink } from 'react-router-dom';
import { useT } from '../app/context';
import { Icon } from '../components/Icon';
import type { IconName } from '../components/icons';
import type { TextKey } from '../lib/i18n';

// YouTube's TV app keeps search first and settings last.
const entries: [string, IconName, TextKey][] = [
  ['/tv/search', 'search', 'search.button'],
  ['/tv', 'home', 'nav.home'],
  ['/tv/subscriptions', 'subscriptions', 'nav.subscriptions'],
  ['/tv/history', 'history', 'nav.history'],
  ['/tv/watch-later', 'watchLater', 'nav.watchLater'],
  ['/tv/settings', 'settings', 'tv.settings'],
];

function TvLogo() {
  const t = useT();
  return (
    <div className="tv-logo" aria-label={t('app.name')}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="15" fill="var(--red)" />
        <path d="M12.5 9.5v13l11-6.5z" fill="#fff" />
      </svg>
      <span className="tv-rail-label">{t('app.name')}</span>
    </div>
  );
}

/** The left rail: icons only, opening to show its labels while it holds the focus. */
export function TvRail() {
  const t = useT();
  return (
    <nav className="tv-rail" data-testid="tv-rail" data-tv-group>
      <TvLogo />
      {entries.map(([to, icon, label]) => (
        <NavLink key={to} to={to} end className="tv-rail-item" data-testid={`rail-${icon}`}>
          <Icon name={icon} />
          <span className="tv-rail-label">{t(label)}</span>
        </NavLink>
      ))}
    </nav>
  );
}
