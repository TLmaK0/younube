import { describe, expect, it } from 'vitest';
import { compact, runs, toSeconds } from '../src/lib/text';

describe('runs', () => {
  it('finds links and timestamps in plain text', () => {
    expect(runs('Intro 0:00, chorus 1:02:03 at https://example.com/a?b=1 end')).toEqual([
      { kind: 'text', text: 'Intro ' },
      { kind: 'time', text: '0:00', seconds: 0 },
      { kind: 'text', text: ', chorus ' },
      { kind: 'time', text: '1:02:03', seconds: 3723 },
      { kind: 'text', text: ' at ' },
      { kind: 'url', text: 'https://example.com/a?b=1' },
      { kind: 'text', text: ' end' },
    ]);
    expect(runs('')).toEqual([]);
  });

  it('converts stamps to seconds', () => {
    expect(toSeconds('3:15')).toBe(195);
  });
});

describe('compact', () => {
  it('formats counts like YouTube and leaves unknown empty', () => {
    expect(compact(19515013, 'en')).toBe('19.5M');
    expect(compact(undefined, 'es')).toBe('');
  });
});
