// A video's audio languages (#93), apart from youtube.ts so they are tested without YouTube.

/**
 * One of a video's audio languages (#93): a dubbed video has several in its HLS master playlist. `name`
 * is the rendition's NAME, what the players select it by; `original` is the one not dubbed.
 */
export type AudioTrack = { lang: string; name: string; original: boolean };

/**
 * The audio languages of an HLS master playlist (#93), once each: every audio group repeats them.
 * YouTube marks none DEFAULT, so the player would pick by the device's language (ExoPlayer) or the
 * first listed (hls.js); the original is the rendition whose NAME ends in "- original" (measured
 * 2026-11-30, issue #93). A video that is not dubbed has one rendition, or none: then it is [].
 */
export function audioTracks(master: string): AudioTrack[] {
  const out: AudioTrack[] = [];
  for (const line of master.split('\n')) {
    if (!line.startsWith('#EXT-X-MEDIA:') || !/TYPE=AUDIO(,|$)/.test(line)) continue;
    const attr = (k: string) => line.match(new RegExp(`[:,]${k}="([^"]*)"`))?.[1];
    const name = attr('NAME');
    if (!name || out.some(t => t.name === name)) continue;
    out.push({ lang: attr('LANGUAGE') ?? '', name, original: / - original$/.test(name) });
  }
  return out.length > 1 ? out : [];
}

/** The rendition to play: the one asked for (by NAME), else the original, else the player's own choice. */
export function audioTrack(tracks: AudioTrack[], asked?: string): AudioTrack | undefined {
  return tracks.find(t => t.name === asked) ?? tracks.find(t => t.original);
}

/** A caption track of the HLS master playlist (#93): WebVTT, which both players render. */
export type CaptionTrack = { lang: string; name: string };

/** The caption tracks of an HLS master playlist, once each, as YouTube lists them. */
export function captionTracks(master: string): CaptionTrack[] {
  const out: CaptionTrack[] = [];
  for (const line of master.split('\n')) {
    if (!line.startsWith('#EXT-X-MEDIA:') || !/TYPE=SUBTITLES(,|$)/.test(line)) continue;
    const attr = (k: string) => line.match(new RegExp(`[:,]${k}="([^"]*)"`))?.[1];
    const name = attr('NAME');
    if (!name || out.some(t => t.name === name)) continue;
    out.push({ lang: attr('LANGUAGE') ?? '', name });
  }
  return out;
}

/** An audio rendition as the menu shows it: "Español - dubbed" → "Español (doblado)". */
export function audioLabel(t: AudioTrack): string {
  return t.name.replace(/ - original$/, ' (original)').replace(/ - dubbed$/, ' (doblado)');
}
