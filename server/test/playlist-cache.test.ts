import { readFileSync } from 'node:fs';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { PlaylistCache } from '../src/media/playlistCache.js';
import { MediaService } from '../src/media/service.js';
import type { YtDlpInfo } from '../src/media/ytdlp.js';
import { mediaRoutes } from '../src/routes/media.js';

const info = JSON.parse(
  readFileSync(new URL('./fixtures/ytdlp-player.json', import.meta.url), 'utf8'),
) as YtDlpInfo;

describe('PlaylistCache', () => {
  it('keeps finished playlists until they expire, never live ones, and stays bounded', () => {
    let now = 0;
    const cache = new PlaylistCache(10, 2, () => now);
    cache.put('vod', '#EXTM3U\n#EXT-X-ENDLIST');
    cache.put('live', '#EXTM3U\nseg.ts');
    expect([cache.get('vod'), cache.get('live')]).toEqual(['#EXTM3U\n#EXT-X-ENDLIST', undefined]);
    cache.put('b', '#EXT-X-ENDLIST');
    cache.put('c', '#EXT-X-ENDLIST');
    expect([cache.get('vod'), cache.get('c')]).toEqual([undefined, '#EXT-X-ENDLIST']);
    now = 11;
    expect(cache.get('c')).toBeUndefined();
  });
});

describe('the proxy keeps finished playlists', () => {
  it('asks googlevideo once for a VOD playlist served twice', async () => {
    let calls = 0;
    const fetcher = (async () => {
      calls++;
      return new Response('#EXTM3U\nseg.ts\n#EXT-X-ENDLIST', {
        headers: { 'content-type': 'application/vnd.apple.mpegurl' },
      });
    }) as typeof fetch;
    const app = Fastify();
    mediaRoutes(app, new MediaService('/x', async () => info, fetcher), fetcher);
    const url = `/api/proxy?u=${encodeURIComponent('https://manifest.googlevideo.com/api/manifest/hls_playlist/x/index.m3u8')}`;
    const [a, b] = [await app.inject(url), await app.inject(url)];
    expect([a.body, b.body, b.headers['content-type'], calls]).toEqual([
      a.body,
      expect.stringContaining('/api/proxy?u='),
      'application/vnd.apple.mpegurl',
      1,
    ]);
  });
});
