import { describe, expect, it } from 'vitest';
import type { Storyboard } from '../../server/src/types';
import { fillOf, parseChapters, segmentAt, toSegments, type Segment } from '../src/lib/chapters';
import { leaveWatch, sameTarget, watchUrl } from '../src/lib/playerTargets';
import { frameAt } from '../src/lib/storyboard';
import { cuesAt, parseVtt } from '../src/lib/vtt';

describe('parseChapters', () => {
  it('reads the timestamp list of a real description, whatever decorates each line', () => {
    const description = [
      'Learn Python.',
      '⌨️ (0:00) Introducción',
      '#2   (00:05:49) variables ❎',
      '12:48 - Installing Python',
      'Credits 1:02:05',
      'Follow me!',
    ].join('\n');
    expect(parseChapters(description)).toEqual([
      { start: 0, title: 'Introducción' },
      { start: 349, title: 'variables ❎' },
      { start: 768, title: 'Installing Python' },
      { start: 3725, title: 'Credits' },
    ]);
  });

  it("follows YouTube's rules: starts at 0:00, three or more, ascending by 10 s at least", () => {
    expect(parseChapters('0:00 a\n1:00 b')).toEqual([]);
    expect(parseChapters('0:10 a\n1:00 b\n2:00 c')).toEqual([]);
    expect(parseChapters('0:00 a\n1:00 b\n2:00 c\n1:30 lyrics')).toHaveLength(3);
    expect(parseChapters('0:00 a\n0:05 b\n2:00 c')).toEqual([]);
    expect(parseChapters('no timestamps 10:00am')).toEqual([]);
  });
});

describe('segments of the progress bar', () => {
  const chapters = [
    { start: 0, title: 'Intro' },
    { start: 60, title: 'Main' },
    { start: 300, title: 'After the end' },
  ];

  it('cuts the bar at each chapter inside the video', () => {
    const segments = toSegments(chapters, 200);
    expect(segments).toEqual([
      { start: 0, end: 60, title: 'Intro' },
      { start: 60, end: 200, title: 'Main' },
    ]);
    expect(segmentAt(segments, 61)?.title).toBe('Main');
    expect(segmentAt(segments, 500)?.title).toBe('Main');
    const [first, second] = segments as [Segment, Segment];
    expect([fillOf(second, 130), fillOf(first, 130), fillOf(second, 0)]).toEqual([0.5, 1, 0]);
  });

  it('is one piece without chapters, even before the duration is known', () => {
    expect(toSegments([], 100)).toEqual([{ start: 0, end: 100, title: '' }]);
    expect(fillOf(toSegments(chapters, 0)[0] as Segment, 5)).toBe(1);
  });
});

describe('frameAt', () => {
  const board: Storyboard = { width: 160, height: 90, cols: 5, rows: 5, interval: 2, sheets: ['a', 'b'] };

  it('finds the sheet and the cell of a second', () => {
    expect(frameAt(board, 0)).toEqual({ sheet: 'a', x: 0, y: 0 });
    expect(frameAt(board, 13)).toEqual({ sheet: 'a', x: 160, y: 90 });
    expect(frameAt(board, 50)).toEqual({ sheet: 'b', x: 0, y: 0 });
  });

  it('stays inside the last sheet past the end and at negative times', () => {
    expect(frameAt(board, 10_000)).toEqual({ sheet: 'b', x: 640, y: 360 });
    expect(frameAt(board, -3).sheet).toBe('a');
  });
});

describe('parseVtt', () => {
  // Shapes measured in YouTube's timedtext (uploaded track, then the auto-generated one).
  const vtt = [
    'WEBVTT',
    'Kind: captions',
    'Language: en',
    '',
    '00:00:18.640 --> 00:00:21.880',
    "♪ We're no strangers to love ♪",
    '',
    '00:00:18.800 --> 00:00:21.790 align:start position:0%',
    ' ',
    "We're<00:00:19.039><c> no</c><00:00:19.359><c> strangers</c> &amp; more",
    '',
    '00:00:21.790 --> 00:00:21.800 align:start position:0%',
    ' ',
    '',
    '1:00:00.000 --> 1:00:01.500',
    'late',
  ].join('\r\n');

  it('keeps timed cues as plain text, dropping word timing and empty cues', () => {
    const cues = parseVtt(vtt);
    expect(cues).toEqual([
      { start: 18.64, end: 21.88, text: "♪ We're no strangers to love ♪" },
      { start: 18.8, end: 21.79, text: "We're no strangers & more" },
      { start: 3600, end: 3601.5, text: 'late' },
    ]);
    expect(cuesAt(cues, 19)).toHaveLength(2);
    expect(cuesAt(cues, 21.88)).toEqual([]);
    expect(parseVtt('&bogus;')).toEqual([]);
  });
});

describe('player targets', () => {
  it('builds watch URLs and compares targets', () => {
    expect(watchUrl({ id: 'a' })).toBe('/watch?v=a');
    expect(watchUrl({ id: 'a', list: 'L' })).toBe('/watch?v=a&list=L');
    expect([sameTarget({ id: 'a' }, { id: 'a' }), sameTarget({ id: 'a' }, { id: 'a', list: 'L' })]).toEqual([
      true,
      false,
    ]);
  });

  it('leaves the watch page back inside the app, or home', () => {
    expect([leaveWatch({ idx: 2 }), leaveWatch({ idx: 0 }), leaveWatch(null)]).toEqual([-1, '/', '/']);
  });
});
