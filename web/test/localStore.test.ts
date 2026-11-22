import { describe, expect, it } from 'vitest';
import { isStringList, localStore } from '../src/lib/localStore';
import type { Store } from '../src/lib/prefs';

const memory = (init: Record<string, string> = {}) => {
  const map = new Map(Object.entries(init));
  const store: Store = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) };
  return { map, store };
};

describe('localStore', () => {
  it('reads the stored value, writes JSON and tells every listener', () => {
    const { map, store } = memory({ h: '["a"]' });
    const s = localStore<string[]>('h', [], isStringList, () => store);
    expect(s.get()).toEqual(['a']);
    let calls = 0;
    const off = s.subscribe(() => calls++);
    s.update((l) => ['b', ...l]);
    expect(s.get()).toEqual(['b', 'a']);
    expect(map.get('h')).toBe('["b","a"]');
    off();
    s.set([]);
    expect(calls).toBe(1);
  });

  it('falls back on missing, malformed or wrongly shaped values, and without storage', () => {
    const { store } = memory({ bad: '{not json', shape: '{"a":1}' });
    expect(localStore('none', ['x'], isStringList, () => store).get()).toEqual(['x']);
    expect(localStore('bad', [], isStringList, () => store).get()).toEqual([]);
    expect(localStore('shape', [], isStringList, () => store).get()).toEqual([]);
    const bare = localStore('k', [], isStringList, () => undefined);
    bare.set(['y']);
    expect(bare.get()).toEqual(['y']);
  });

  it('recognises lists of strings only', () => {
    expect(isStringList(['a'])).toBe(true);
    expect(isStringList([1])).toBe(false);
    expect(isStringList('a')).toBe(false);
  });
});
