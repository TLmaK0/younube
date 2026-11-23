// What a recording keeps of a video's media (issue #49). googlevideo's HLS master lists every
// quality, and hls.js picks among them by measured bandwidth, so WHICH segments a browser asks for
// depends on timing. A recording must not: while recording, every quality of the master is pointed
// at its smallest H.264 rendition (and that rendition's audio), which is then recorded WHOLE. The
// quality menu still lists every height; whichever one is picked plays the same recorded bytes.
// Measured 2026-11-23 on dQw4w9WgXcQ: 144p (itag 269) + its 48 kbit/s audio (233) ≈ 3.4 MB.

export function isMaster(url: URL): boolean {
  return url.hostname === 'manifest.googlevideo.com' && url.pathname.includes('/hls_variant/');
}

interface Variant {
  inf: string;
  uri: string;
}

const STREAM = '#EXT-X-STREAM-INF:';
const attr = (line: string, name: string) => new RegExp(`${name}="([^"]*)"`).exec(line)?.[1] ?? '';
const bandwidth = (v: Variant) => Number(/BANDWIDTH=(\d+)/.exec(v.inf)?.[1] ?? Infinity);

function variants(lines: string[]): Variant[] {
  return lines.flatMap((line, i) =>
    line.startsWith(STREAM) ? [{ inf: line, uri: lines[i + 1] ?? '' }] : [],
  );
}

function smallest(all: Variant[]): Variant | undefined {
  const h264 = all.filter((v) => attr(v.inf, 'CODECS').startsWith('avc1'));
  return [...(h264.length ? h264 : all)].sort((a, b) => bandwidth(a) - bandwidth(b))[0];
}

function pinLine(line: string, previous: string, chosen: Variant): string[] {
  if (previous.startsWith(STREAM)) return [chosen.uri];
  if (line.startsWith(STREAM))
    return [
      line
        .replace(/CODECS="[^"]*"/, `CODECS="${attr(chosen.inf, 'CODECS')}"`)
        .replace(/AUDIO="[^"]*"/, `AUDIO="${attr(chosen.inf, 'AUDIO')}"`),
    ];
  const otherAudio = /TYPE=AUDIO/.test(line) && attr(line, 'GROUP-ID') !== attr(chosen.inf, 'AUDIO');
  return otherAudio ? [] : [line];
}

/** The master with every quality on one rendition, and that rendition's playlists (video, audio). */
export function pinMaster(text: string): { text: string; playlists: string[] } {
  const lines = text.split('\n');
  const chosen = smallest(variants(lines));
  if (!chosen) return { text, playlists: [] };
  const pinned = lines.flatMap((line, i) => pinLine(line, lines[i - 1] ?? '', chosen));
  const group = attr(chosen.inf, 'AUDIO');
  const audio = lines.find((l) => /TYPE=AUDIO/.test(l) && attr(l, 'GROUP-ID') === group);
  return { text: pinned.join('\n'), playlists: [chosen.uri, ...(audio ? [attr(audio, 'URI')] : [])] };
}

/** Every URI a media playlist names: its segments, and an init segment if it has one. */
export function mediaUris(playlist: string, base: string): string[] {
  const lines = playlist.split('\n').map((l) => l.trim());
  const maps = lines.filter((l) => l.startsWith('#EXT-X-MAP')).map((l) => attr(l, 'URI'));
  const segments = lines.filter((l) => l && !l.startsWith('#'));
  return [...maps, ...segments].map((uri) => new URL(uri, base).href);
}
