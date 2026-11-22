import { createContext, useContext } from 'react';
import { translate, type Lang, type TextKey } from '../lib/i18n';
import type { Appearance, Theme } from '../lib/prefs';

export interface AppState {
  lang: Lang;
  /** what the user chose in "Aspecto" */
  appearance: Appearance;
  /** the theme painted: the choice, or the device's for "device" */
  theme: Theme;
  /** YouTube's Restricted Mode, sent as restricted=1 to the listings that honour it */
  restricted: boolean;
  guideOpen: boolean;
  setLang(lang: Lang): void;
  setAppearance(appearance: Appearance): void;
  setRestricted(on: boolean): void;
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
