import { describe, expect, it } from 'vitest';
import { activeLine, isAuto, posterOf, toTranscript } from '../src/lib/transcript';
import { parseVtt } from '../src/lib/vtt';

// Shapes copied from /api/captions/dQw4w9WgXcQ (lang=en and lang=a.en), measured 2026-11-22.
const uploaded = `WEBVTT

00:00:18.640 --> 00:00:21.880
♪ We're no strangers to love ♪

00:00:22.640 --> 00:00:26.960
♪ You know the rules
and so do I ♪

00:00:27.040 --> 00:00:27.100
 `;

const auto = `WEBVTT

00:00:18.800 --> 00:00:22.869
we're<00:00:19.039><c> no</c><c> strangers</c>

00:00:22.869 --> 00:00:22.879
we're no strangers

00:00:22.879 --> 00:00:27.000
we're no strangers
to love you know the rules

00:00:27.000 --> 00:00:27.010
to love you know the rules

00:00:27.010 --> 00:00:31.000
to love you know the rules
and so do I`;

describe('transcript', () => {
  it('shows an uploaded cue as one line and drops empty cues', () => {
    expect(toTranscript(parseVtt(uploaded), false)).toEqual([
      { start: 18.64, text: "♪ We're no strangers to love ♪" },
      { start: 22.64, text: '♪ You know the rules and so do I ♪' },
    ]);
  });

  it('keeps each rolling auto-generated line once, at the cue that brought it', () => {
    expect(toTranscript(parseVtt(auto), true)).toEqual([
      { start: 18.8, text: "we're no strangers" },
      { start: 22.879, text: 'to love you know the rules' },
      { start: 27.01, text: 'and so do I' },
    ]);
  });

  it('knows an auto-generated track by its id', () => {
    const tracks = [
      { id: 'en', lang: 'en', auto: false },
      { id: 'a.en', lang: 'en', auto: true },
    ];
    expect(isAuto(tracks, 'a.en')).toBe(true);
    expect(isAuto(tracks, 'en')).toBe(false);
    expect(isAuto(tracks, 'xx')).toBe(false);
  });

  it('marks the last line that has started', () => {
    const lines = [
      { start: 1, text: 'a' },
      { start: 5, text: 'b' },
    ];
    expect(activeLine(lines, 0)).toBe(-1);
    expect(activeLine(lines, 1)).toBe(0);
    expect(activeLine(lines, 9)).toBe(1);
  });

  it("uses the details' thumbnail as poster, else the video's hqdefault", () => {
    expect(posterOf('abc', 'https://i.ytimg.com/vi/abc/maxresdefault.jpg')).toContain('maxresdefault');
    expect(posterOf('abc')).toBe('https://i.ytimg.com/vi/abc/hqdefault.jpg');
  });
});
