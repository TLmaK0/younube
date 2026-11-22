import { describe, expect, it } from 'vitest';
import { allowedUrl } from '../src/media/allow.js';
import { TtlCache } from '../src/media/cache.js';
import { isPlaylist, rewritePlaylist } from '../src/media/hls.js';
import { toStreams } from '../src/media/streams.js';

const MASTER = 'https://manifest.googlevideo.com/api/manifest/hls_variant/id/x/file/index.m3u8';

describe('rewritePlaylist', () => {
  it('sends segment lines and URI attributes through the proxy, resolving relative ones', () => {
    const text = [
      '#EXTM3U',
      '#EXT-X-MEDIA:TYPE=AUDIO,URI="https://a.googlevideo.com/audio.m3u8"',
      '',
      'seg/1.ts',
    ].join('\n');
    const out = rewritePlaylist(text, MASTER).split('\n');
    expect(out[0]).toBe('#EXTM3U');
    expect(out[1]).toBe(
      `#EXT-X-MEDIA:TYPE=AUDIO,URI="/api/proxy?u=${encodeURIComponent('https://a.googlevideo.com/audio.m3u8')}"`,
    );
    expect(out[2]).toBe('');
    expect(out[3]).toBe(
      `/api/proxy?u=${encodeURIComponent('https://manifest.googlevideo.com/api/manifest/hls_variant/id/x/file/seg/1.ts')}`,
    );
  });

  it('recognises playlists by content type or by URL', () => {
    expect(isPlaylist('/x', 'application/vnd.apple.mpegurl')).toBe(true);
    expect(isPlaylist('/api/manifest/hls_playlist/id/1', null)).toBe(true);
    expect(isPlaylist('/videoplayback', 'video/mp2t')).toBe(false);
  });
});

describe('allowedUrl', () => {
  it('lets YouTube media and image hosts through over https only', () => {
    expect(allowedUrl('https://rr1---sn-x.googlevideo.com/videoplayback?x=1')?.hostname).toBe(
      'rr1---sn-x.googlevideo.com',
    );
    expect(allowedUrl('https://i.ytimg.com/vi/x/hq.jpg')).toBeDefined();
    expect(allowedUrl('https://yt3.ggpht.com/a')).toBeDefined();
  });

  it('refuses everything else, including tricks', () => {
    for (const bad of [
      'http://rr1.googlevideo.com/x',
      'https://evil.com/googlevideo.com',
      'https://googlevideo.com.evil.com/',
      'https://u:p@rr.googlevideo.com/',
      'https://rr.googlevideo.com:8443/',
      'https://169.254.169.254/',
      'not a url',
    ]) {
      expect(allowedUrl(bad), bad).toBeUndefined();
    }
  });
});

describe('toStreams', () => {
  it('points at our HLS route and the proxied 360p fallback', () => {
    const s = toStreams({
      id: 'dQw4w9WgXcQ',
      duration: 213,
      formats: [
        { format_id: '18', url: 'https://r.googlevideo.com/p' },
        { format_id: '233', protocol: 'm3u8_native', manifest_url: MASTER },
      ],
    });
    expect(s).toEqual({
      id: 'dQw4w9WgXcQ',
      live: false,
      duration: 213,
      hls: '/api/hls/dQw4w9WgXcQ',
      progressive: `/api/proxy?u=${encodeURIComponent('https://r.googlevideo.com/p')}`,
      master: MASTER,
      captions: [],
      captionSources: {},
    });
  });

  it('leaves out what yt-dlp did not find', () => {
    expect(toStreams({ id: 'x', is_live: true })).toEqual({
      id: 'x',
      live: true,
      duration: undefined,
      hls: undefined,
      progressive: undefined,
      master: undefined,
      captions: [],
      captionSources: {},
    });
  });
});

describe('TtlCache', () => {
  it('reuses a value until it expires and forgets failures', async () => {
    let now = 0;
    const cache = new TtlCache<number>(10, () => now);
    let calls = 0;
    const load = async () => ++calls;
    expect(await cache.get('k', load)).toBe(1);
    expect(await cache.get('k', load)).toBe(1);
    now = 11;
    expect(await cache.get('k', load)).toBe(2);
    await expect(cache.get('f', () => Promise.reject(new Error('x')))).rejects.toThrow();
    await Promise.resolve();
    expect(await cache.get('f', load)).toBe(3);
  });
});
