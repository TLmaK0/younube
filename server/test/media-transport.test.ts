import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { MediaService } from '../src/media/service.js';
import { ytDlpInfo } from '../src/media/ytdlp.js';
import { mediaRoutes } from '../src/routes/media.js';

// UNIT tests of the media code around its transport, with a fake fetch and a stand-in yt-dlp.
// The real thing is driven by server/features/streams.feature.
describe('media transport with a fake fetch', () => {
  const upstream = async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    if (u.includes('master'))
      return new Response('#EXTM3U\nhttps://r.googlevideo.com/v.m3u8', {
        headers: { 'content-type': 'application/vnd.apple.mpegurl' },
      });
    const range = new Headers(init?.headers).get('range');
    return new Response('bytes', {
      status: range ? 206 : 200,
      headers: { 'content-type': 'video/mp2t', 'content-range': 'bytes 0-4/5' },
    });
  };

  it('serves a rewritten master and proxies bytes with their headers', async () => {
    const media = new MediaService(
      '/x',
      async (_b, id) => ({
        id,
        formats: [{ protocol: 'm3u8_native', manifest_url: 'https://manifest.googlevideo.com/master' }],
      }),
      upstream as typeof fetch,
    );
    const app = Fastify();
    mediaRoutes(app, media, upstream as typeof fetch);
    expect((await app.inject('/api/hls/aaaaaaaaaaa')).body).toContain('/api/proxy?u=');
    expect(
      (await app.inject(`/api/proxy?u=${encodeURIComponent('https://r.googlevideo.com/master.m3u8')}`)).body,
    ).toContain('/api/proxy?u=');
    const seg = await app.inject({
      url: `/api/proxy?u=${encodeURIComponent('https://r.googlevideo.com/seg')}`,
      headers: { range: 'bytes=0-4' },
    });
    expect([seg.statusCode, seg.headers['content-range'], seg.body]).toEqual([206, 'bytes 0-4/5', 'bytes']);
    const streams = await app.inject('/api/streams/aaaaaaaaaaa');
    expect(streams.json()).not.toHaveProperty('master');
  });

  it('calls an upstream failure upstream', async () => {
    const down = (async () => new Response('', { status: 403 })) as typeof fetch;
    const media = new MediaService(
      '/x',
      async (_b, id) => ({
        id,
        formats: [{ protocol: 'm3u8', manifest_url: 'https://m.googlevideo.com/m' }],
      }),
      down,
    );
    await expect(media.master('aaaaaaaaaaa')).rejects.toMatchObject({ reason: 'upstream' });
  });
});

describe('ytDlpInfo runs the binary it is given', () => {
  it('parses its JSON and passes the id after --', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'ytdlp-'));
    const bin = join(dir, 'yt-dlp');
    writeFileSync(bin, '#!/bin/sh\nfor last; do :; done\nprintf \'{"id":"%s"}\' "${last##*=}"\n');
    chmodSync(bin, 0o755);
    expect(await ytDlpInfo(bin, 'abcdefghijk')).toEqual({ id: 'abcdefghijk' });
    writeFileSync(bin, '#!/bin/sh\nexit 1\n');
    await expect(ytDlpInfo(bin, 'abcdefghijk')).rejects.toThrow();
  });
});
