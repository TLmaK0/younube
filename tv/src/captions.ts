// Captions drawn by the app (#93): YouTube's WebVTT for the chosen track, read into cues and shown
// over the video at the playing position. Not the players' own: react-native-video builds an HLS
// source on Android with HlsMediaSource.Factory, which drops side-loaded subtitles (measured
// 2026-12-01: "Text track not found"), and the HLS itself only carries captions made by hand.

export type Cue = { start: number; end: number; text: string };

const seconds = (t: string) => {
  const p = t.split(':').map(Number);
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
};

/**
 * The cues of a WebVTT file, text without tags. YouTube's automatic captions roll: each cue repeats
 * the line before it, and between them come 10 ms cues of that line alone; both read fine as is.
 */
export function parseVtt(vtt: string): Cue[] {
  const cues: Cue[] = [];
  for (const block of vtt.replace(/\r/g, '').split(/\n\n+/)) {
    const lines = block.split('\n');
    const i = lines.findIndex(l => l.includes('-->'));
    if (i < 0) continue;
    const m = lines[i].match(/([\d:.]+)\s*-->\s*([\d:.]+)/);
    if (!m) continue;
    const text = lines
      .slice(i + 1)
      .map(l => l.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').trim())
      .filter(Boolean)
      .join('\n');
    if (text) cues.push({ start: seconds(m[1]), end: seconds(m[2]), text });
  }
  return cues.sort((a, b) => a.start - b.start);
}

/** The text at a time: the last cue begun and not ended (cues sorted by start). */
export function cueAt(cues: Cue[], t: number): string {
  let lo = 0;
  let hi = cues.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cues[mid].start <= t) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  for (let k = found; k >= 0 && k > found - 4; k--) if (cues[k].end > t) return cues[k].text;
  return '';
}
