// A video's audio languages, captions and qualities (#93), from its HLS master playlist and the
// player response's names; apart from youtube.ts so they are tested without YouTube.

/**
 * One of a dubbed video's audio languages. `name` is the rendition's NAME in the HLS, what the
 * players select it by; `label` is how YouTube's TV app shows it ("Español", "Inglés (US) original").
 */
export type AudioTrack = { lang: string; name: string; label: string; original: boolean };
/** A caption track of the HLS (WebVTT, which both players render), with YouTube's label ("Inglés"). */
export type CaptionTrack = { lang: string; name: string; label: string };
/** A height the HLS offers, and the highest bitrate it is offered at (to cap the native players). */
export type Quality = { height: number; bandwidth: number };
export type Tracks = { audio: AudioTrack[]; captions: CaptionTrack[]; qualities: Quality[] };

/** An attribute of an HLS tag: quoted (may hold commas) or bare. */
const attr = (line: string, k: string) => {
  const m = line.match(new RegExp(`[:,]${k}=(?:"([^"]*)"|([^,]*))`));
  return m ? m[1] ?? m[2] : undefined;
};

/** Spanish order, accents aside ("Árabe" after "Alemán"), as YouTube's menus list languages. */
const fold = (s: string) => s.toLowerCase().replace(/[áàä]/g, 'a').replace(/[éèë]/g, 'e').replace(/[íìï]/g, 'i').replace(/[óòö]/g, 'o').replace(/[úùü]/g, 'u');
const byLabel = <T extends { label: string }>(a: T, b: T) => (fold(a.label) < fold(b.label) ? -1 : fold(a.label) > fold(b.label) ? 1 : 0);

/**
 * The tracks of an HLS master playlist (#93), each once (every audio group repeats the languages).
 * YouTube marks no audio rendition DEFAULT, so a player would pick by the device's language
 * (ExoPlayer) or the first listed (hls.js); the original is the one whose NAME ends in "- original"
 * (measured 2026-11-30, issue #93). `player` is the /player response, for the labels in Spanish:
 * audio by YT-EXT-AUDIO-CONTENT-ID = audioTrack.id, captions by language (not the automatic ones,
 * which the HLS does not carry). A video with a single language has `audio` [].
 */
export function hlsTracks(master: string, player?: any): Tracks {
  const audioNames = new Map<string, string>();
  for (const f of player?.streamingData?.adaptiveFormats ?? []) if (f.audioTrack?.id) audioNames.set(f.audioTrack.id, f.audioTrack.displayName);
  const captionNames = new Map<string, string>();
  for (const c of player?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [])
    if (c.kind !== 'asr' && !captionNames.has(c.languageCode)) captionNames.set(c.languageCode, c.name?.simpleText ?? c.name?.runs?.[0]?.text);

  const audio: AudioTrack[] = [];
  const captions: CaptionTrack[] = [];
  const heights = new Map<number, number>();
  for (const line of master.split('\n')) {
    if (line.startsWith('#EXT-X-MEDIA:')) {
      const name = attr(line, 'NAME');
      const lang = attr(line, 'LANGUAGE') ?? '';
      if (!name) continue;
      if (/TYPE=AUDIO(,|$)/.test(line) && !audio.some(t => t.name === name)) {
        const original = / - original$/.test(name);
        const label = audioNames.get(attr(line, 'YT-EXT-AUDIO-CONTENT-ID') ?? '') ?? name.replace(/ - (original|dubbed)$/, original ? ' original' : '');
        audio.push({ lang, name, label, original });
      } else if (/TYPE=SUBTITLES(,|$)/.test(line) && !captions.some(t => t.name === name)) {
        captions.push({ lang, name, label: captionNames.get(lang) ?? name });
      }
    } else if (line.startsWith('#EXT-X-STREAM-INF:')) {
      const height = Number(line.match(/RESOLUTION=\d+x(\d+)/)?.[1]);
      const bandwidth = Number(attr(line, 'BANDWIDTH'));
      if (height && bandwidth) heights.set(height, Math.max(bandwidth, heights.get(height) ?? 0));
    }
  }
  return {
    audio: audio.length > 1 ? audio.sort(byLabel) : [],
    captions: captions.sort(byLabel),
    qualities: [...heights].map(([height, bandwidth]) => ({ height, bandwidth })).sort((a, b) => b.height - a.height),
  };
}

/** The rendition to play: the one asked for (by NAME), else the original, else the player's own choice. */
export function audioTrack(tracks: AudioTrack[], asked?: string): AudioTrack | undefined {
  return tracks.find(t => t.name === asked) ?? tracks.find(t => t.original);
}

/**
 * The captions CC turns on (#93): the last ones chosen, else those in the language being heard,
 * else Spanish, else the first. YouTube's app turned on "Inglés" for MrBeast's original English.
 */
export function captionsFor(tracks: CaptionTrack[], last: string | undefined, hearing: string | undefined): CaptionTrack | undefined {
  const base = (l?: string) => (l ?? '').split('-')[0];
  return (
    tracks.find(t => t.name === last) ??
    (hearing ? tracks.find(t => base(t.lang) === base(hearing)) : undefined) ??
    tracks.find(t => base(t.lang) === 'es') ??
    tracks[0]
  );
}
