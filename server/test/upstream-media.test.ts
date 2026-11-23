import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MediaService } from '../src/media/service.js';
import { YtDlpError, type YtDlpInfo } from '../src/media/ytdlp.js';
import { seamFetch, type Fetch } from '../src/upstream/fetch.js';
import { upstreamFetch, useUpstream } from '../src/upstream/index.js';
import { isMaster, mediaUris, pinMaster } from '../src/upstream/pin.js';
import { seamYtDlp, type Resolve } from '../src/upstream/ytdlp.js';

// Shaped like the HLS master googlevideo answered for dQw4w9WgXcQ (measured 2026-11-23): separate
// audio groups, H.264 and VP9 variants, subtitles; URIs shortened.
const MASTER = [
  '#EXTM3U',
  '#EXT-X-MEDIA:URI="https://m.googlevideo.com/a233",TYPE=AUDIO,GROUP-ID="233",NAME="Default"',
  '#EXT-X-MEDIA:URI="https://m.googlevideo.com/a234",TYPE=AUDIO,GROUP-ID="234",NAME="Default"',
  '#EXT-X-MEDIA:URI="https://m.googlevideo.com/en",TYPE=SUBTITLES,GROUP-ID="vtt",LANGUAGE="en"',
  '#EXT-X-STREAM-INF:BANDWIDTH=385245,CODECS="avc1.4D4015,mp4a.40.2",RESOLUTION=426x240,AUDIO="234"',
  'https://m.googlevideo.com/v229',
  '#EXT-X-STREAM-INF:BANDWIDTH=168130,CODECS="avc1.4D400C,mp4a.40.5",RESOLUTION=256x144,AUDIO="233"',
  'https://m.googlevideo.com/v269',
  '#EXT-X-STREAM-INF:BANDWIDTH=78539,CODECS="vp09.00.10.08,mp4a.40.5",RESOLUTION=256x144,AUDIO="233"',
  'https://m.googlevideo.com/v602',
].join('\n');
const playlist = (name: string) =>
  `#EXTM3U\n#EXTINF:5.0,\n${name}/s0\n#EXTINF:5.0,\n${name}/s1\n#EXT-X-ENDLIST`;

describe('pinning a master to one rendition', () => {
  it('points every quality at the smallest H.264 rendition and its audio, keeping every height', () => {
    const { text, playlists } = pinMaster(MASTER);
    expect(playlists).toEqual(['https://m.googlevideo.com/v269', 'https://m.googlevideo.com/a233']);
    const lines = text.split('\n');
    expect(lines.filter((l) => l.startsWith('https://'))).toEqual(
      Array(3).fill('https://m.googlevideo.com/v269'),
    );
    expect(
      lines.filter((l) => l.includes('CODECS="avc1.4D400C,mp4a.40.5"') && l.includes('AUDIO="233"')),
    ).toHaveLength(3);
    expect(text).toContain('RESOLUTION=426x240');
    expect(text).not.toContain('a234');
    expect(text).toContain('TYPE=SUBTITLES');
  });

  it('falls back to the smallest variant without H.264, and leaves a master without variants alone', () => {
    const vp9 = MASTER.split('\n')
      .filter((l) => !l.includes('avc1') && !/v2(29|69)$/.test(l))
      .join('\n');
    expect(pinMaster(vp9).playlists).toEqual([
      'https://m.googlevideo.com/v602',
      'https://m.googlevideo.com/a233',
    ]);
    expect(pinMaster('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nhttps://m/v').playlists).toEqual([
      'https://m/v',
    ]);
    expect(pinMaster('#EXTM3U')).toEqual({ text: '#EXTM3U', playlists: [] });
  });

  it('lists a media playlist URIs, its init segment first, resolved against the playlist', () => {
    const text = '#EXTM3U\n#EXT-X-MAP:URI="init.mp4"\n#EXTINF:5,\nseg/1.ts\n\nhttps://o/2.ts';
    expect(mediaUris(text, 'https://h/p/list.m3u8')).toEqual([
      'https://h/p/init.mp4',
      'https://h/p/seg/1.ts',
      'https://o/2.ts',
    ]);
    expect(isMaster(new URL('https://manifest.googlevideo.com/api/manifest/hls_variant/x'))).toBe(true);
    expect(isMaster(new URL('https://manifest.googlevideo.com/api/manifest/hls_playlist/x'))).toBe(false);
  });
});

describe('recording a master records its whole pinned rendition', () => {
  const masterUrl = 'https://manifest.googlevideo.com/api/manifest/hls_variant/id/1';
  const live =
    (failing = ''): Fetch =>
    async (input) => {
      const url = String(input);
      if (url === failing) return new Response('', { status: 403 });
      if (url === masterUrl)
        return new Response(MASTER, { headers: { 'content-type': 'application/x-mpegurl' } });
      if (/\/s\d$/.test(url))
        return new Response(new Uint8Array(8), { headers: { 'content-type': 'video/mp2t' } });
      return new Response(playlist(url), { headers: { 'content-type': 'application/x-mpegurl' } });
    };

  it('so replay serves the pinned master and every segment of the rendition', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'upstream-'));
    await (await seamFetch({ mode: 'record', dir }, live())(masterUrl)).text();
    const replay = seamFetch({ mode: 'replay', dir }, live('everything'));
    expect(await (await replay(masterUrl)).text()).not.toContain('v229');
    for (const name of ['v269', 'a233'])
      for (const seg of ['', '/s0', '/s1'])
        expect((await replay(`https://m.googlevideo.com/${name}${seg}`)).status).toBe(200);
    expect((await replay('https://m.googlevideo.com/v229')).status).toBe(502);
  });

  it('and fails the recording when a segment of it cannot be had', async () => {
    const record = seamFetch(
      { mode: 'record', dir: mkdtempSync(join(tmpdir(), 'upstream-')) },
      live('https://m.googlevideo.com/a233/s1'),
    );
    await expect(record(masterUrl)).rejects.toThrow(/a233\/s1: HTTP 403/);
  });
});

describe('the upstream seam for yt-dlp', () => {
  const info: YtDlpInfo = { id: 'dQw4w9WgXcQ', duration: 213 };
  const wall = new YtDlpError("ERROR: [youtube] jNQXAC9IVRw: Sign in to confirm you're not a bot.");
  const live: Resolve = async (_bin, id) => {
    if (id === 'jNQXAC9IVRw') throw wall;
    if (id === 'nobinaryxxx') throw new Error('yt-dlp not found');
    return info;
  };

  it('is the live yt-dlp in live mode', () => {
    expect(seamYtDlp({ mode: 'live', dir: '/x' }, live)).toBe(live);
  });

  it('records the JSON and the wall, and replays both without yt-dlp', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'upstream-'));
    const record = seamYtDlp({ mode: 'record', dir }, live);
    expect(await record('/bin', 'dQw4w9WgXcQ')).toEqual(info);
    await expect(record('/bin', 'jNQXAC9IVRw')).rejects.toBe(wall);
    await expect(record('/bin', 'nobinaryxxx')).rejects.toThrow('not found');
    const replay = seamYtDlp({ mode: 'replay', dir }, async () => {
      throw new Error('replay ran yt-dlp');
    });
    expect(await replay('/bin', 'dQw4w9WgXcQ')).toEqual(info);
    const media = new MediaService('/bin', replay);
    await expect(media.streams('jNQXAC9IVRw')).rejects.toMatchObject({ reason: 'bot_check', status: 403 });
    await expect(media.streams('nobinaryxxx')).rejects.toMatchObject({ reason: 'upstream', status: 502 });
  });
});

describe('the seam the running server uses', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is the global fetch until a server picks a mode, then that mode', async () => {
    vi.stubGlobal('fetch', async () => new Response('live'));
    expect(await (await upstreamFetch('https://www.youtube.com/')).text()).toBe('live');
    const seam = useUpstream({ mode: 'replay', dir: mkdtempSync(join(tmpdir(), 'upstream-')) });
    expect((await upstreamFetch('https://www.youtube.com/')).status).toBe(502);
    expect(seam.fetch).not.toBe(globalThis.fetch);
    expect(useUpstream({ mode: 'live', dir: '/x' }).fetch).toBe(globalThis.fetch);
  });
});
