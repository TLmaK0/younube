import { createContext, useContext } from 'react';
import { translate, type Lang, type TextKey } from '../lib/i18n';
import type { Theme } from '../lib/prefs';

export interface AppState {
  lang: Lang;
  theme: Theme;
  guideOpen: boolean;
  setLang(lang: Lang): void;
  setTheme(theme: Theme): void;
  toggleGuide(): void;
  closeGuide(): void;
}

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const app = useContext(AppContext);
  if (!app) throw new Error('useApp outside AppProvider');
  return app;
}

export function useT(): (key: TextKey, vars?: Record<string, string | number>) => string {
  const { lang } = useApp();
  return (key, vars) => translate(lang, key, vars);
}
