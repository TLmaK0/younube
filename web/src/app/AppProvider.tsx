import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { pickLang, type Lang } from '../lib/i18n';
import { pickTheme, read, write, type Theme } from '../lib/prefs';
import { AppContext, type AppState } from './context';

const store = typeof localStorage === 'undefined' ? undefined : localStorage;
const prefersLight = () => window.matchMedia?.('(prefers-color-scheme: light)').matches ?? false;

function usePersisted<T extends string>(key: string, initial: () => T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(initial);
  const set = useCallback((v: T) => (write(store, key, v), setValue(v)), [key]);
  return [value, set];
}

function useAppState(): AppState {
  const [theme, setTheme] = usePersisted<Theme>('theme', () =>
    pickTheme(read(store, 'theme'), prefersLight()),
  );
  const [lang, setLang] = usePersisted<Lang>('lang', () => pickLang(read(store, 'lang'), navigator.language));
  const [guideOpen, setGuideOpen] = useState(() => window.innerWidth >= 1312);
  useEffect(() => void (document.documentElement.dataset.theme = theme), [theme]);
  useEffect(() => void (document.documentElement.lang = lang), [lang]);
  const toggleGuide = useCallback(() => setGuideOpen((o) => !o), []);
  const closeGuide = useCallback(() => setGuideOpen(false), []);
  return useMemo(
    () => ({ lang, theme, guideOpen, setLang, setTheme, toggleGuide, closeGuide }),
    [lang, theme, guideOpen, setLang, setTheme, toggleGuide, closeGuide],
  );
}

export function AppProvider({ children }: { children: ReactNode }) {
  return <AppContext.Provider value={useAppState()}>{children}</AppContext.Provider>;
}
