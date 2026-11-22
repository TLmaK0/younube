import { useApp, useT } from '../../app/context';
import { Icon } from '../../components/Icon';
import type { IconName } from '../../components/icons';
import { write } from '../../lib/prefs';
import { UI_PREF } from '../../lib/tvAgent';
import { bridge } from '../bridge';

interface ItemProps {
  id: string;
  icon: IconName;
  label: string;
  onPress: () => void;
  first?: boolean;
}

function Item({ id, icon, label, onPress, first }: ItemProps) {
  return (
    <button
      className="tv-setting"
      data-tv-id={id}
      data-testid={id}
      data-tv-autofocus={first}
      onClick={onPress}
    >
      <Icon name={icon} />
      {label}
    </button>
  );
}

// Leaving for the desktop interface is remembered, so "/" stops sending this TV back to /tv.
function toDesktop() {
  write(typeof localStorage === 'undefined' ? undefined : localStorage, UI_PREF, 'desktop');
  window.location.assign('/?tv=0');
}

function ServerItem() {
  const t = useT();
  const app = bridge();
  if (!app) return null;
  return (
    <Item id="setting-server" icon="dns" label={t('tv.changeServer')} onPress={() => app.changeServer()} />
  );
}

function ThemeItem() {
  const t = useT();
  const { theme, setTheme } = useApp();
  const dark = theme === 'dark';
  const value = t(dark ? 'tv.themeDark' : 'tv.themeLight');
  const flip = () => setTheme(dark ? 'light' : 'dark');
  return (
    <Item
      id="setting-theme"
      icon={dark ? 'dark' : 'light'}
      label={t('tv.theme', { value })}
      onPress={flip}
      first
    />
  );
}

function LangItem() {
  const t = useT();
  const { lang, setLang } = useApp();
  const flip = () => setLang(lang === 'es' ? 'en' : 'es');
  return <Item id="setting-lang" icon="language" label={t('lang.switch')} onPress={flip} />;
}

// Theme, language, the way back to the desktop interface and, inside the Android TV app, the
// server it connects to.
export function TvSettings() {
  const t = useT();
  return (
    <div className="tv-page tv-settings" data-testid="tv-settings">
      <h1>{t('tv.settings')}</h1>
      <ThemeItem />
      <LangItem />
      <Item id="setting-desktop" icon="computer" label={t('tv.desktop')} onPress={toDesktop} />
      <ServerItem />
    </div>
  );
}
