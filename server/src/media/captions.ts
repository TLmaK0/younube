import type { CaptionTrack } from '../types.js';
import type { YtDlpSub, YtDlpSubs } from './ytdlp.js';

// Caption tracks come from yt-dlp's own extraction (subtitles = uploaded, automatic_captions =
// YouTube's speech recognition). The upstream URLs stay on the server: the browser only ever
// names a track id, and the server fetches YouTube's timedtext as WebVTT.

const parse = (raw: string | undefined) => (raw && URL.canParse(raw) ? new URL(raw) : undefined);
const isTimedtext = (url: URL) =>
  url.protocol === 'https:' && url.hostname === 'www.youtube.com' && url.pathname === '/api/timedtext';

export function timedtextUrl(raw: string | undefined): URL | undefined {
  const url = parse(raw);
  return url && isTimedtext(url) ? url : undefined;
}

const vttOf = (subs: YtDlpSub[] = []) => subs.map((s) => timedtextUrl(s.url)).find((u) => u);

// The auto-generated list also holds every machine translation (a `tlang` parameter): only the
// original speech track is a track; translation is offered separately, to the UI's language.
const original = (url: URL) => !url.searchParams.has('tlang');

interface Found {
  track: CaptionTrack;
  url: string;
}

function entry([key, list]: [string, YtDlpSub[]], auto: boolean): Found | undefined {
  const url = vttOf(list);
  if (!url || !original(url)) return undefined;
  const lang = key.replace(/-orig$/, '');
  return { track: { id: auto ? `a.${lang}` : lang, lang, auto }, url: url.href };
}

function collect(subs: YtDlpSubs | undefined, auto: boolean): Found[] {
  const found = new Map<string, Found>();
  for (const f of Object.entries(subs ?? {}).map((e) => entry(e, auto)))
    if (f && !found.has(f.track.id)) found.set(f.track.id, f);
  return [...found.values()];
}

export function captionTracks(manual?: YtDlpSubs, auto?: YtDlpSubs) {
  const all = [...collect(manual, false), ...collect(auto, true)];
  return {
    captions: all.map((f) => f.track),
    captionSources: Object.fromEntries(all.map((f) => [f.track.id, f.url])),
  };
}

const LANG = /^[a-z]{2,3}(-[A-Za-z0-9]{2,4})?$/;

export const validLang = (lang: string | undefined): boolean => lang === undefined || LANG.test(lang);

export function vttUrl(source: string, tlang?: string): string {
  const url = new URL(source);
  url.searchParams.set('fmt', 'vtt');
  if (tlang) url.searchParams.set('tlang', tlang);
  return url.href;
}
