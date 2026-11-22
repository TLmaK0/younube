import { describe, expect, it } from 'vitest';
import { pickAppearance, read, resolveTheme, write, type Store } from '../src/lib/prefs';

const broken: Store = {
  getItem: () => {
    throw new Error('denied');
  },
  setItem: () => {
    throw new Error('denied');
  },
};

describe('prefs', () => {
  it('reads and writes through a store, and survives one that throws', () => {
    const map = new Map<string, string>();
    const store: Store = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) };
    write(store, 'a', '1');
    expect(read(store, 'a')).toBe('1');
    expect(read(store, 'b')).toBeNull();
    expect(read(broken, 'a')).toBeNull();
    expect(() => write(broken, 'a', '1')).not.toThrow();
    expect(read(undefined, 'a')).toBeNull();
  });

  it('keeps a stored appearance, otherwise follows the device', () => {
    expect(pickAppearance('light')).toBe('light');
    expect(pickAppearance('dark')).toBe('dark');
    expect(pickAppearance(null)).toBe('device');
    expect(pickAppearance('nonsense')).toBe('device');
  });

  it('resolves the device appearance from the system, dark by default', () => {
    expect(resolveTheme('light', false)).toBe('light');
    expect(resolveTheme('dark', true)).toBe('dark');
    expect(resolveTheme('device', true)).toBe('light');
    expect(resolveTheme('device', false)).toBe('dark');
  });
});
