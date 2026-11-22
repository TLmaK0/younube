import { describe, expect, it } from 'vitest';
import { forget, mergeSuggestions, remember } from '../src/lib/searchHistory';

describe('search history', () => {
  it('remembers newest first, trimmed, without duplicates, bounded', () => {
    expect(remember(['a', 'b'], ' b ')).toEqual(['b', 'a']);
    expect(remember(['a'], '  ')).toEqual(['a']);
    const many = Array.from({ length: 60 }, (_, i) => `q${i}`);
    expect(remember(many, 'new')).toHaveLength(50);
  });

  it('forgets one entry', () => {
    expect(forget(['a', 'b'], 'a')).toEqual(['b']);
  });

  it('shows the history alone in an empty box', () => {
    expect(mergeSuggestions(['lofi', 'jazz'], ['x'], '')).toEqual([
      { text: 'lofi', history: true },
      { text: 'jazz', history: true },
    ]);
  });

  it('puts matching history first and drops suggestions already there', () => {
    const items = mergeSuggestions(['Lofi beats', 'jazz'], ['Lofi beats', 'lofi girl'], 'lo');
    expect(items).toEqual([
      { text: 'Lofi beats', history: true },
      { text: 'lofi girl', history: false },
    ]);
  });
});
