import { useApp, useT } from '../app/context';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';

function ThemeToggle() {
  const { theme, setTheme } = useApp();
  const t = useT();
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      className="icon-btn"
      data-testid="theme-toggle"
      aria-label={t(next === 'dark' ? 'theme.toDark' : 'theme.toLight')}
      title={t(next === 'dark' ? 'theme.toDark' : 'theme.toLight')}
      onClick={() => setTheme(next)}
    >
      <Icon name={theme === 'dark' ? 'light' : 'dark'} />
    </button>
  );
}

function LangToggle() {
  const { lang, setLang } = useApp();
  const t = useT();
  return (
    <button
      className="icon-btn"
      aria-label={t('lang.switch')}
      title={t('lang.switch')}
      onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
    >
      <Icon name="language" />
    </button>
  );
}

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
      <SearchBox />
      <div className="masthead-end">
        <LangToggle />
        <ThemeToggle />
      </div>
    </header>
  );
}
