import { describe, expect, it } from 'vitest';
import { at, bestImage, deepFind, text } from '../src/yt/nodes.js';

describe('node readers', () => {
  it('walks paths through objects and arrays, returning undefined off the tree', () => {
    expect(at({ a: [{ b: 1 }] }, 'a', 0, 'b')).toBe(1);
    expect(at({ a: 1 }, 'a', 'b')).toBeUndefined();
  });

  it('reads text from strings and {text}, treating empty as missing', () => {
    expect(text('x')).toBe('x');
    expect(text({ text: 'y' })).toBe('y');
    expect(text('')).toBeUndefined();
    expect(text({ text: 3 })).toBeUndefined();
  });

  it('finds a key deep inside lists', () => {
    expect(deepFind([{ a: { b: [{ key: 'v' }] } }], 'key')).toBe('v');
    expect(deepFind([1, 2], 'key')).toBeUndefined();
  });

  it('picks the widest image and fixes protocol-relative URLs', () => {
    expect(bestImage([{ url: 'a', width: 10 }, { url: '//b', width: 20 }, { url: 'c' }])).toBe('https://b');
    expect(bestImage(undefined)).toBeUndefined();
  });
});
