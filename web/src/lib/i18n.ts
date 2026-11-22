import { es } from '../i18n/es';
import { en } from '../i18n/en';

// Every visible string comes from this table (skill ui-texts-and-failures): code keeps the KEY,
// the language is chosen when rendering.
export type TextKey = keyof typeof es;
export type Lang = 'es' | 'en';

const tables: Record<Lang, Record<TextKey, string>> = { es, en };

export function pickLang(preferred: string | null, navigatorLang: string): Lang {
  const candidate = (preferred ?? navigatorLang).slice(0, 2);
  return candidate === 'en' ? 'en' : 'es';
}

export function translate(lang: Lang, key: TextKey, vars: Record<string, string | number> = {}): string {
  const text = tables[lang][key];
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}
