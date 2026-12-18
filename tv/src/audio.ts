// A video's audio languages, captions and qualities (#93), from its HLS master playlist and the
// player response's names; apart from youtube.ts so they are tested without YouTube.
import { LANG } from './i18n';

/**
 * One of a dubbed video's audio languages. `name` is the rendition's NAME in the HLS, what the
 * players select it by; `label` is how YouTube's TV app shows it ("Español", "Inglés (US) original").
 */
export type AudioTrack = { lang: string; name: string; label: string; original: boolean };
/**
 * A caption track as YouTube lists it, automatic ones too ("Español (generados automáticamente)"):
 * the HLS only carries the ones made by hand, and most videos have only automatic ones. `url` gives
 * it as WebVTT (YouTube's timedtext, no token needed; measured 2026-12-01). `name` is its key: the
 * label, which YouTube never repeats in one video.
 */
export type CaptionTrack = { lang: string; name: string; label: string; url: string; auto: boolean };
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
 * (measured 2026-11-30, issue #93). `player` is the /player response: the audio labels in Spanish
 * (by YT-EXT-AUDIO-CONTENT-ID = audioTrack.id) and every caption track, in YouTube's order. A video
 * with a single language has `audio` [].
 */
export function hlsTracks(master: string, player?: any): Tracks {
  const audioNames = new Map<string, string>();
  for (const f of player?.streamingData?.adaptiveFormats ?? []) if (f.audioTrack?.id) audioNames.set(f.audioTrack.id, f.audioTrack.displayName);
  const captions: CaptionTrack[] = [];
  for (const c of player?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? []) {
    const label: string | undefined = c.name?.simpleText ?? c.name?.runs?.map((r: any) => r.text).join('');
    if (!label || !c.baseUrl || captions.some(t => t.name === label)) continue;
    captions.push({ lang: c.languageCode ?? '', name: label, label, url: c.baseUrl + '&fmt=vtt', auto: c.kind === 'asr' });
  }

  const audio: AudioTrack[] = [];
  const heights = new Map<number, number>();
  for (const line of master.split('\n')) {
    if (line.startsWith('#EXT-X-MEDIA:')) {
      const name = attr(line, 'NAME');
      const lang = attr(line, 'LANGUAGE') ?? '';
      if (!name) continue;
      if (/TYPE=AUDIO(,|$)/.test(line) && !audio.some(t => t.name === name)) {
        const original = / - original$/.test(name);
        const label = audioNames.get(attr(line, 'YT-EXT-AUDIO-CONTENT-ID') ?? '') ?? name.replace(/ - (original|dubbed|dubbed-auto)$/, original ? ' original' : '');
        audio.push({ lang, name, label, original });
      }
    } else if (line.startsWith('#EXT-X-STREAM-INF:')) {
      const height = Number(line.match(/RESOLUTION=\d+x(\d+)/)?.[1]);
      const bandwidth = Number(attr(line, 'BANDWIDTH'));
      if (height && bandwidth) heights.set(height, Math.max(bandwidth, heights.get(height) ?? 0));
    }
  }
  return {
    audio: audio.length > 1 ? audio.sort(byLabel) : [],
    captions,
    qualities: [...heights].map(([height, bandwidth]) => ({ height, bandwidth })).sort((a, b) => b.height - a.height),
  };
}

/** The rendition to play: the one asked for (by NAME), else the original, else the player's own choice. */
export function audioTrack(tracks: AudioTrack[], asked?: string): AudioTrack | undefined {
  return tracks.find(t => t.name === asked) ?? tracks.find(t => t.original);
}

/**
 * The captions CC turns on (#93): the last ones chosen, else those in the language being heard,
 * else the app's language (#107), else the first. YouTube's app turned on "Inglés" for MrBeast's original English.
 */
export function captionsFor(tracks: CaptionTrack[], last: string | undefined, hearing: string | undefined, own: string = LANG): CaptionTrack | undefined {
  const base = (l?: string) => (l ?? '').split('-')[0];
  // Made by hand before automatic, in each language.
  const ranked = [...tracks.filter(t => !t.auto), ...tracks.filter(t => t.auto)];
  return (
    tracks.find(t => t.name === last) ??
    (hearing ? ranked.find(t => base(t.lang) === base(hearing)) : undefined) ??
    ranked.find(t => base(t.lang) === own) ??
    ranked[0]
  );
}
