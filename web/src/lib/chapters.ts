import type { Chapter } from '../../../server/src/types';
import { clamp, toSeconds } from './time';

// YouTube turns timestamps in a description into chapters when the list starts at 0:00, has at
// least three entries in ascending order, each at least 10 seconds long.
const STAMP = /(?:^|[\s([])((?:\d{1,2}:)?\d{1,2}:\d{2})(?=$|[\s)\]])/;
const EDGES = /^[\s\-–—:|)\]•·]+|[\s\-–—:|([•·]+$/g;

function lineChapter(line: string): Chapter | undefined {
  const match = STAMP.exec(line);
  if (!match) return undefined;
  const after = line.slice(match.index + match[0].length).replace(EDGES, '');
  const before = line.slice(0, match.index).replace(EDGES, '');
  return { start: toSeconds(String(match[1])), title: after || before };
}

function ascendingRun(found: Chapter[]): Chapter[] {
  const run: Chapter[] = [];
  for (const chapter of found.slice(found.findIndex((c) => c.start === 0))) {
    const last = run.at(-1);
    if (last && chapter.start < last.start + 10) break;
    run.push(chapter);
  }
  return run;
}

export function parseChapters(description: string): Chapter[] {
  const found = description
    .split('\n')
    .map(lineChapter)
    .filter((c): c is Chapter => !!c);
  const run = found.some((c) => c.start === 0) ? ascendingRun(found) : [];
  return run.length >= 3 ? run : [];
}

export interface Segment {
  start: number;
  end: number;
  title: string;
}

// The progress bar's pieces: one per chapter inside the video, or a single one without chapters.
export function toSegments(chapters: Chapter[], duration: number): Segment[] {
  const inside = chapters.filter((c) => c.start < duration);
  if (inside.length < 2) return [{ start: 0, end: duration, title: '' }];
  return inside.map((c, i) => ({ start: c.start, end: inside[i + 1]?.start ?? duration, title: c.title }));
}

export function segmentAt(segments: Segment[], time: number): Segment | undefined {
  return segments.find((s) => time >= s.start && time < s.end) ?? segments.at(-1);
}

// How much of a segment lies before `time`, 0..1.
export function fillOf(segment: Segment, time: number): number {
  return clamp((time - segment.start) / (segment.end - segment.start || 1), 0, 1);
}
