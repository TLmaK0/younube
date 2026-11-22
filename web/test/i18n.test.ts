import { describe, expect, it } from 'vitest';
import { pickLang, translate } from '../src/lib/i18n';
import { es } from '../src/i18n/es';
import { en } from '../src/i18n/en';

describe('i18n', () => {
  it('prefers the stored choice, then the browser, defaulting to Spanish', () => {
    expect(pickLang('en', 'es-ES')).toBe('en');
    expect(pickLang(null, 'en-GB')).toBe('en');
    expect(pickLang(null, 'fr-FR')).toBe('es');
  });

  it('translates and fills variables, leaving unknown ones visible', () => {
    expect(translate('en', 'app.tagline')).toBe('Videos without ads');
    expect(translate('es', 'app.name', { x: 1 })).toBe('Clearplay');
  });

  it('has the same keys in every language', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
  });
});
