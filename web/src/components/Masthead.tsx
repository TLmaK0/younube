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

export function Masthead() {
  return (
    <header className="masthead">
      <Start />
      <div className="masthead-center">
        <SearchBox />
        <VoiceSearch />
      </div>
      <div className="masthead-end">
        <SettingsMenu />
      </div>
    </header>
  );
}
