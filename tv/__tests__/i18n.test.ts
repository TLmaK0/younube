import { MENU, TEXTS } from '../src/i18n';

test('every text has a Spanish and an English entry, none empty (#107)', () => {
  expect(Object.keys(TEXTS.en).sort()).toEqual(Object.keys(TEXTS.es).sort());
  for (const lang of [TEXTS.es, TEXTS.en]) {
    for (const v of Object.values(lang)) {
      const text = typeof v === 'function' ? (v as (x: any) => string)('x') : v;
      expect(typeof text).toBe('string');
      expect(text.length).toBeGreaterThan(0);
    }
  }
});

test("YouTube's menu entries are recognised in both languages", () => {
  expect(MENU.play.test('Reproducir') && MENU.play.test('Play')).toBe(true);
  expect(MENU.watchLater.test('Guardar en Ver más tarde') && MENU.watchLater.test('Save to Watch later')).toBe(true);
  expect(MENU.notInterested.test('No me interesa') && MENU.notInterested.test('Not interested')).toBe(true);
  expect(MENU.dontRecommend.test('No recomendar canal') && MENU.dontRecommend.test("Don't recommend channel")).toBe(true);
});
