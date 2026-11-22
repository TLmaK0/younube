import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { MediaService } from '../src/media/service.js';
import { ytDlpInfo } from '../src/media/ytdlp.js';

describe('MediaService without the network', () => {
  it('refuses an id that is not a YouTube id before running anything', async () => {
    await expect(new MediaService('/nope').streams('../../etc')).rejects.toMatchObject({
      reason: 'bad_request',
    });
  });

  it('calls a failed resolution unavailable', async () => {
    const failing = new MediaService('/nope', async () => {
      throw new Error('Video unavailable');
    });
    await expect(failing.streams('aaaaaaaaaaa')).rejects.toMatchObject({
      reason: 'unavailable',
      status: 404,
    });
  });

  it('does not keep an answer without HLS, and keeps one with it', async () => {
    let calls = 0;
    const flaky = new MediaService('/nope', async (_b, id) => ({
      id,
      formats: ++calls > 1 ? [{ protocol: 'm3u8', manifest_url: 'https://m.googlevideo.com/m' }] : [],
    }));
    expect((await flaky.streams('aaaaaaaaaaa')).hls).toBeUndefined();
    expect((await flaky.streams('aaaaaaaaaaa')).hls).toBe('/api/hls/aaaaaaaaaaa');
    await flaky.streams('aaaaaaaaaaa');
    expect(calls).toBe(2);
  });

  it('has no master for a video without HLS', async () => {
    const noHls = new MediaService('/nope', async (_b, id) => ({ id }));
    await expect(noHls.master('aaaaaaaaaaa')).rejects.toMatchObject({ reason: 'unavailable' });
  });

  it('says out loud when yt-dlp is not installed', async () => {
    await expect(ytDlpInfo('/nonexistent/yt-dlp', 'aaaaaaaaaaa')).rejects.toThrow(/npm run setup/);
  });
});

describe('media routes without the network', () => {
  const app = () => buildApp(loadConfig({ WEB_DIST: '/nonexistent', YT_DLP: '/nonexistent/yt-dlp' }));

  it('refuses a proxy target outside YouTube', async () => {
    const res = await (await app()).inject(`/api/proxy?u=${encodeURIComponent('http://127.0.0.1:22/')}`);
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'bad_request' });
  });

  it('answers unavailable when streams cannot be resolved', async () => {
    const res = await (await app()).inject('/api/streams/aaaaaaaaaaa');
    expect(res.json()).toEqual({ error: 'unavailable' });
  });
});
