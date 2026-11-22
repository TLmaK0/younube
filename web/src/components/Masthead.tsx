import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp, useT } from '../app/context';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';
import { SettingsMenu } from './settings/SettingsMenu';
import { VoiceSearch } from './VoiceSearch';

function Start() {
  const { toggleGuide } = useApp();
  const t = useT();
  return (
    <div className="masthead-start">
      <button
        className="icon-btn"
        data-testid="guide-button"
        aria-label={t('nav.menu')}
        onClick={toggleGuide}
      >
        <Icon name="menu" />
      </button>
      <Logo />
    </div>
  );
}

type Narrow = { icon: 'search' | 'back'; label: string; onClick: () => void };

// The phone-width masthead's buttons (parity.css shows them below 657px): a search icon that opens
// the field across the whole bar, and the back arrow that closes it, as on YouTube.
function NarrowButton({ icon, label, onClick }: Narrow) {
  return (
    <button
      className="icon-btn narrow-only"
      aria-label={label}
      onClick={onClick}
      data-testid={`narrow-${icon}`}
    >
      <Icon name={icon} />
    </button>
  );
}

// Open while searching on a phone; any navigation (a search sent, a suggestion picked) closes it.
function useNarrowSearch() {
  const [open, setOpen] = useState(false);
  const { pathname, search } = useLocation();
  useEffect(() => setOpen(false), [pathname, search]);
  return { open, show: () => setOpen(true), hide: () => setOpen(false) };
}

export function Masthead() {
  const t = useT();
  const narrow = useNarrowSearch();
  return (
    <header className={`masthead${narrow.open ? ' searching' : ''}`}>
      <Start />
      <div className="masthead-center">
        <NarrowButton icon="back" label={t('search.back')} onClick={narrow.hide} />
        <SearchBox focus={narrow.open} />
        <VoiceSearch />
      </div>
      <div className="masthead-end">
        <NarrowButton icon="search" label={t('search.button')} onClick={narrow.show} />
        <SettingsMenu />
      </div>
    </header>
  );
}
