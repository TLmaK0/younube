import { describe, expect, it } from 'vitest';
import type { CaptionTrack } from '../../server/src/types';
import { captionChoices, captionLabel, isChoice } from '../src/lib/captionMenu';
import { translate } from '../src/lib/i18n';
import { captionsUrl, defaultChoice, languageName, sameChoice, translateChoice } from '../src/lib/captions';
import { readFlag, readNumber, type Store } from '../src/lib/prefs';
import { actionFor, toSeconds } from '../src/lib/time';

const rick: CaptionTrack[] = [
  { id: 'de-DE', lang: 'de-DE', auto: false },
  { id: 'en', lang: 'en', auto: false },
  { id: 'es-419', lang: 'es-419', auto: false },
  { id: 'a.en', lang: 'en', auto: true },
];

describe('caption choices', () => {
  it('names languages in the UI language, capitalised like YouTube', () => {
    expect(languageName('es-419', 'es')).toBe('Español (Latinoamérica)');
    expect(languageName('de-DE', 'en')).toBe('German (Germany)');
    expect(languageName('!!', 'es')).toBe('!!');
  });

  it("prefers an uploaded track in the UI's language, else the first uploaded, else auto", () => {
    expect(defaultChoice(rick, 'es')).toEqual({ track: 'es-419' });
    expect(defaultChoice(rick.slice(0, 1), 'en')).toEqual({ track: 'de-DE' });
    expect(defaultChoice(rick.slice(3), 'es')).toEqual({ track: 'a.en' });
    expect(defaultChoice([], 'es')).toBeUndefined();
  });

  it("offers auto-translate only when no track speaks the UI's language", () => {
    expect(translateChoice(rick, 'es')).toBeUndefined();
    expect(translateChoice(rick.slice(3), 'es')).toEqual({ track: 'a.en', tlang: 'es' });
    expect(translateChoice([], 'es')).toBeUndefined();
  });

  it('builds the captions URL and compares choices', () => {
    expect(captionsUrl('x', { track: 'a.en', tlang: 'es' })).toBe('/api/captions/x?lang=a.en&tlang=es');
    expect([sameChoice({ track: 'en' }, { track: 'en' }), sameChoice(undefined, { track: 'en' })]).toEqual([
      true,
      false,
    ]);
  });
});

describe("the Subtitles panel, in YouTube's Spanish", () => {
  const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string>) =>
    translate('es', key, vars);
  const autoOnly = rick.slice(3);

  it('lists Off, every track and auto-translate when no track speaks Spanish', () => {
    expect(captionChoices(rick, 'es', t).map((c) => c.label)).toEqual([
      'Desactivados',
      'Alemán (Alemania)',
      'Español (Latinoamérica)',
      'Inglés',
      'Inglés (generados automáticamente)',
    ]);
    expect(captionChoices(autoOnly, 'es', t).at(-1)).toEqual({
      key: { track: 'a.en', tlang: 'es' },
      label: 'Traducir automáticamente',
    });
  });

  it('labels the current choice', () => {
    expect(captionLabel(rick, undefined, 'es', t)).toBe('Desactivados');
    expect(captionLabel(rick, { track: 'zz' }, 'es', t)).toBe('Desactivados');
    expect(captionLabel(rick, { track: 'es-419' }, 'es', t)).toBe('Español (Latinoamérica)');
    expect(captionLabel(autoOnly, { track: 'a.en', tlang: 'es' }, 'es', t)).toBe(
      'Inglés (generados automáticamente) >> Español',
    );
    expect([isChoice({ track: 'en' })({ track: 'en' }), isChoice()({ track: 'en' })]).toEqual([true, false]);
  });
});

describe('player prefs and keys', () => {
  const map = new Map<string, string>([
    ['on', '1'],
    ['off', '0'],
    ['vol', '0.4'],
    ['loud', '7'],
  ]);
  const store: Store = { getItem: (k) => map.get(k) ?? null, setItem: () => undefined };

  it('reads flags and volumes with defaults', () => {
    expect([
      readFlag(store, 'on', false),
      readFlag(store, 'off', true),
      readFlag(store, 'none', true),
    ]).toEqual([true, false, true]);
    expect([readNumber(store, 'vol', 1), readNumber(store, 'loud', 1), readNumber(store, 'none', 1)]).toEqual(
      [0.4, 1, 1],
    );
  });

  it('knows c and i, and reads clock stamps', () => {
    expect([actionFor('c'), actionFor('I')]).toEqual(['captions', 'miniplayer']);
    expect([toSeconds('1:02:05'), toSeconds('0:30')]).toEqual([3725, 30]);
  });
});
