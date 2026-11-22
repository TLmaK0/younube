import { describe, expect, it } from 'vitest';
import { cycle } from '../src/lib/cycle';
import { FocusMemory } from '../src/lib/focusMemory';
import { keyId, layout, MAX_QUERY, press } from '../src/lib/osk';
import { isTvAgent, wantsTv } from '../src/lib/tvAgent';
import { isDirection, tvKey } from '../src/lib/tvKeys';

// User agents as these devices send them (Chromecast with Google TV, Fire TV Stick, Sony Bravia,
// a Samsung smart TV), and two that are not TVs.
const agents = {
  googleTv:
    'Mozilla/5.0 (Linux; Android 12; Chromecast Build/STTE.230319.008; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/119.0 Mobile Safari/537.36 GoogleTV',
  androidTv: 'Mozilla/5.0 (Linux; Android 9; SHIELD Android TV Build/PPR1.180610.011) AppleWebKit/537.36',
  fire: 'Mozilla/5.0 (Linux; Android 9; AFTKA Build/PS7633) AppleWebKit/537.36 (KHTML, like Gecko) Silk/112',
  bravia: 'Mozilla/5.0 (Linux; Android 10; BRAVIA 4K VH2 Build/QTG3.200305.006.S292) AppleWebKit/537.36',
  samsung:
    'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) 76.0 TV Safari/537.36',
  generic: 'Mozilla/5.0 (Linux; Android 11; TV) AppleWebKit/537.36',
  ours: 'Mozilla/5.0 (Linux; Android 14; sdk_google_atv64_arm64; wv) AppleWebKit/537.36 Chrome/113 Mobile Safari/537.36 ClearplayTV',
  phone:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36',
  desktop: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36',
};

describe('TV user agents', () => {
  it('recognises our Android TV app, Android TV, Fire TV, Bravia, smart TVs and Google TV', () => {
    for (const ua of [
      agents.googleTv,
      agents.androidTv,
      agents.fire,
      agents.bravia,
      agents.samsung,
      agents.generic,
    ])
      expect(isTvAgent(ua)).toBe(true);
  });

  it('leaves phones and desktops alone', () => {
    expect(isTvAgent(agents.phone)).toBe(false);
    expect(isTvAgent(agents.desktop)).toBe(false);
  });

  it('lets ?tv=1 / ?tv=0 and the stored choice decide before the user agent', () => {
    expect(wantsTv(agents.desktop, '?tv=1', null)).toBe(true);
    expect(wantsTv(agents.bravia, '?tv=0', null)).toBe(false);
    expect(wantsTv(agents.bravia, '', 'desktop')).toBe(false);
    expect(wantsTv(agents.bravia, '?tv=1', 'desktop')).toBe(true);
    expect(wantsTv(agents.bravia, '', null)).toBe(true);
    expect(wantsTv(agents.desktop, '?q=x', null)).toBe(false);
  });
});

describe('remote keys', () => {
  it('maps the D-pad, OK, every Back and the media keys', () => {
    expect(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].map(tvKey)).toEqual([
      'up',
      'down',
      'left',
      'right',
    ]);
    expect(tvKey('Enter')).toBe('ok');
    expect(['Escape', 'Backspace', 'GoBack', 'BrowserBack'].map(tvKey)).toEqual([
      'back',
      'back',
      'back',
      'back',
    ]);
    expect(tvKey('MediaPlayPause')).toBe('playPause');
    expect(tvKey('MediaFastForward')).toBe('forward');
    expect(tvKey('MediaRewind')).toBe('rewind');
  });

  it('ignores anything else, including prototype names', () => {
    expect(tvKey('a')).toBeUndefined();
    expect(tvKey('constructor')).toBeUndefined();
  });

  it('tells directions from the other keys', () => {
    expect(isDirection('left')).toBe(true);
    expect(isDirection('ok')).toBe(false);
    expect(isDirection(undefined)).toBe(false);
  });
});

describe('focus memory', () => {
  it('recalls the last focused element of each page and forgets the oldest pages', () => {
    const memory = new FocusMemory(2);
    memory.remember('/tv', 'a');
    memory.remember('/tv', 'b');
    memory.remember('/tv/search?q=x', 'c');
    expect(memory.recall('/tv')).toBe('b');
    memory.remember('/tv/history', 'd');
    expect(memory.recall('/tv')).toBeUndefined();
    expect(memory.recall('/tv/search?q=x')).toBe('c');
    expect(new FocusMemory().recall('/tv')).toBeUndefined();
  });
});

describe('on-screen keyboard', () => {
  it('types letters, digits and single spaces between words', () => {
    let q = '';
    for (const key of [
      { char: 'r' },
      { action: 'space' },
      { char: 'k' },
      { action: 'space' },
      { action: 'space' },
    ] as const)
      q = press(q, key);
    expect(q).toBe('r k ');
    expect(press('', { action: 'space' })).toBe('');
  });

  it('deletes, clears and leaves the query alone on search', () => {
    expect(press('rick', { action: 'delete' })).toBe('ric');
    expect(press('', { action: 'delete' })).toBe('');
    expect(press('rick', { action: 'clear' })).toBe('');
    expect(press('rick', { action: 'search' })).toBe('rick');
  });

  it('caps the query length', () => {
    expect(press('x'.repeat(MAX_QUERY), { char: 'y' })).toHaveLength(MAX_QUERY);
  });

  it('has every letter and digit once, and a stable id per key', () => {
    const ids = layout.flat().map(keyId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of 'abcdefghijklmnñopqrstuvwxyz0123456789') expect(ids).toContain(`key-${c}`);
    expect(ids).toContain('key-search');
  });
});

describe('cycling a setting', () => {
  it('moves to the next choice and wraps round, starting over from an unknown one', () => {
    expect(cycle(['device', 'dark', 'light'], 'device')).toBe('dark');
    expect(cycle(['device', 'dark', 'light'], 'light')).toBe('device');
    expect(cycle(['es', 'en'], 'fr')).toBe('es');
  });
});
