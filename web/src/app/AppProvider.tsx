import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { pickLang, type Lang } from '../lib/i18n';
import { pickAppearance, read, resolveTheme, write, type Appearance } from '../lib/prefs';
import { AppContext, type AppState } from './context';
import { browserStorage } from './local';

const store = browserStorage();
const lightQuery = () => window.matchMedia?.('(prefers-color-scheme: light)');

function usePersisted<T extends string>(key: string, initial: () => T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(initial);
  const set = useCallback((v: T) => (write(store, key, v), setValue(v)), [key]);
  return [value, set];
}

// "Usar tema del dispositivo" follows the system live, as YouTube's does.
function usePrefersLight(): boolean {
  const [light, setLight] = useState(() => lightQuery()?.matches ?? false);
  useEffect(() => {
    const query = lightQuery();
    const onChange = () => setLight(query?.matches ?? false);
    query?.addEventListener?.('change', onChange);
    return () => query?.removeEventListener?.('change', onChange);
  }, []);
  return light;
}

function useRestricted() {
  const [flag, setFlag] = usePersisted<'1' | '0'>('restricted', () =>
    read(store, 'restricted') === '1' ? '1' : '0',
  );
  const setRestricted = useCallback((on: boolean) => setFlag(on ? '1' : '0'), [setFlag]);
  return { restricted: flag === '1', setRestricted };
}

function usePrefs() {
  const [appearance, setAppearance] = usePersisted<Appearance>('theme', () =>
    pickAppearance(read(store, 'theme')),
  );
  const [lang, setLang] = usePersisted<Lang>('lang', () => pickLang(read(store, 'lang'), navigator.language));
  const { restricted, setRestricted } = useRestricted();
  const theme = resolveTheme(appearance, usePrefersLight());
  useEffect(() => void (document.documentElement.dataset.theme = theme), [theme]);
  useEffect(() => void (document.documentElement.lang = lang), [lang]);
  return useMemo(
    () => ({ appearance, setAppearance, theme, lang, setLang, restricted, setRestricted }),
    [appearance, setAppearance, theme, lang, setLang, restricted, setRestricted],
  );
}

function useGuide() {
  const [guideOpen, setGuideOpen] = useState(() => window.innerWidth >= 1312);
  const toggleGuide = useCallback(() => setGuideOpen((o) => !o), []);
  const closeGuide = useCallback(() => setGuideOpen(false), []);
  return useMemo(() => ({ guideOpen, toggleGuide, closeGuide }), [guideOpen, toggleGuide, closeGuide]);
}

function useAppState(): AppState {
  const prefs = usePrefs();
  const guide = useGuide();
  return useMemo(() => ({ ...prefs, ...guide }), [prefs, guide]);
}

export function AppProvider({ children }: { children: ReactNode }) {
  return <AppContext.Provider value={useAppState()}>{children}</AppContext.Provider>;
}
