import type { CaptionTrack } from '../../../server/src/types';
import type { Cue } from './vtt';

// One line of YouTube's transcript panel: where it starts and what it says.
export interface TranscriptLine {
  start: number;
  text: string;
}

const linesOf = (cue: Cue) =>
  cue.text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

// YouTube's auto-generated tracks roll: every cue repeats the line before it, and 10 ms cues
// repeat the whole window. Only a line not among the last two shown is new.
function rolling(cues: Cue[]): TranscriptLine[] {
  const out: TranscriptLine[] = [];
  for (const cue of cues)
    for (const text of linesOf(cue))
      if (!out.slice(-2).some((l) => l.text === text)) out.push({ start: cue.start, text });
  return out;
}

// An uploaded track wraps one sentence over two lines; the transcript shows it as one.
const joined = (cues: Cue[]): TranscriptLine[] =>
  cues.map((c) => ({ start: c.start, text: linesOf(c).join(' ') })).filter((l) => l.text);

export function toTranscript(cues: Cue[], auto: boolean): TranscriptLine[] {
  return auto ? rolling(cues) : joined(cues);
}

export function isAuto(tracks: CaptionTrack[], id: string): boolean {
  return tracks.find((t) => t.id === id)?.auto === true;
}

// The line being spoken at `time`: the last one that has started, or -1 before the first.
export function activeLine(lines: TranscriptLine[], time: number): number {
  let index = -1;
  lines.forEach((l, i) => {
    if (l.start <= time) index = i;
  });
  return index;
}

// The video's thumbnail, YouTube's poster until the first frame: the largest one the details
// name, else the one every video has.
export function posterOf(id: string, thumbnail?: string): string {
  return thumbnail ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
