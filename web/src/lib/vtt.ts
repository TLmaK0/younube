import { toSeconds } from './time';

export interface Cue {
  start: number;
  end: number;
  text: string;
}

const TIMING = /^((?:\d+:)?\d{2}:\d{2}\.\d{3})\s+-->\s+((?:\d+:)?\d{2}:\d{2}\.\d{3})/;
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };

// Cue text without WebVTT markup: YouTube's auto-generated tracks time every word (<00:00:19.039>
// and <c> tags), which the caption window does not show.
const plain = (line: string) => line.replace(/<[^>]*>/g, '').replace(/&\w+;/g, (e) => ENTITIES[e] ?? e);

function toCue(block: string): Cue | undefined {
  const lines = block.split('\n');
  const at = lines.findIndex((l) => TIMING.test(l));
  const timing = TIMING.exec(lines[at] ?? '');
  const text = lines
    .slice(at + 1)
    .map(plain)
    .join('\n')
    .trim();
  return timing && text
    ? { start: toSeconds(String(timing[1])), end: toSeconds(String(timing[2])), text }
    : undefined;
}

export function parseVtt(text: string): Cue[] {
  return text
    .replace(/\r/g, '')
    .split(/\n\n+/)
    .map(toCue)
    .filter((c): c is Cue => !!c);
}

export function cuesAt(cues: Cue[], time: number): string[] {
  return cues.filter((c) => time >= c.start && time < c.end).map((c) => c.text);
}
