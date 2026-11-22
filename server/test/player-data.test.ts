import { readFileSync } from 'node:fs';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { toApiError } from '../src/errors.js';
import { captionTracks, timedtextUrl, validLang, vttUrl } from '../src/media/captions.js';
import { MediaService } from '../src/media/service.js';
import { chaptersOf, storyboardOf } from '../src/media/storyboard.js';
import { publicStreams, toStreams } from '../src/media/streams.js';
import type { YtDlpInfo } from '../src/media/ytdlp.js';
import { mediaRoutes } from '../src/routes/media.js';

// Recorded yt-dlp output (see its _captured line), trimmed to captions and storyboards.
const info = JSON.parse(
  readFileSync(new URL('./fixtures/ytdlp-player.json', import.meta.url), 'utf8'),
) as YtDlpInfo;

describe('captionTracks', () => {
  it('lists uploaded tracks and the original auto-generated one, never the translations', () => {
    const { captions, captionSources } = captionTracks(info.subtitles, info.automatic_captions);
    expect(captions).toEqual([
      { id: 'en', lang: 'en', auto: false },
      { id: 'es-419', lang: 'es-419', auto: false },
      { id: 'a.en', lang: 'en', auto: true },
    ]);
    expect(Object.keys(captionSources)).toEqual(['en', 'es-419', 'a.en']);
    for (const url of Object.values(captionSources))
      expect(url).toMatch(/^https:\/\/www\.youtube\.com\/api\/timedtext\?/);
  });

  it('accepts only YouTube timedtext URLs as sources', () => {
    expect(timedtextUrl('https://www.youtube.com/api/timedtext?v=x')).toBeDefined();
    for (const bad of [
      undefined,
      'nonsense',
      'http://www.youtube.com/api/timedtext',
      'https://evil.com/api/timedtext',
      'https://www.youtube.com/watch',
    ])
      expect(timedtextUrl(bad), String(bad)).toBeUndefined();
    expect(captionTracks({ xx: [{ ext: 'vtt', url: 'https://evil.com/api/timedtext' }] }).captions).toEqual(
      [],
    );
  });

  it('asks timedtext for WebVTT, translated when asked', () => {
    const src = 'https://www.youtube.com/api/timedtext?v=x&fmt=json3';
    expect(vttUrl(src)).toBe('https://www.youtube.com/api/timedtext?v=x&fmt=vtt');
    expect(vttUrl(src, 'es')).toBe('https://www.youtube.com/api/timedtext?v=x&fmt=vtt&tlang=es');
    expect([validLang(undefined), validLang('es'), validLang('pt-BR'), validLang('x&y=1')]).toEqual([
      true,
      true,
      true,
      false,
    ]);
  });
});

describe('storyboardOf and chaptersOf', () => {
  it('picks the widest storyboard, its grid, timing and proxied sheets', () => {
    const sb = storyboardOf(info.formats);
    expect(sb).toMatchObject({ width: 320, height: 180, cols: 3, rows: 3 });
    expect(sb?.interval).toBeCloseTo(1.97, 2);
    expect(sb?.sheets.length).toBeGreaterThan(5);
    expect(sb?.sheets[0]).toMatch(/^\/api\/proxy\?u=https%3A%2F%2Fi\.ytimg\.com%2Fsb%2F/);
    expect(storyboardOf([{ format_id: 'sb0', width: 1 }])).toBeUndefined();
    expect(storyboardOf()).toBeUndefined();
  });

  it('keeps chapters only when there are at least two', () => {
    const chapters = [
      { start_time: 0, title: 'Intro' },
      { start_time: 90, title: 'Main' },
    ];
    expect(chaptersOf({ id: 'x', chapters })).toEqual([
      { start: 0, title: 'Intro' },
      { start: 90, title: 'Main' },
    ]);
    expect(chaptersOf({ id: 'x', chapters: [{}] })).toBeUndefined();
    expect(chaptersOf({ id: 'x', chapters: null })).toBeUndefined();
  });

  it('never shows the browser an upstream URL', () => {
    const shown = publicStreams(toStreams(info));
    expect(shown).not.toHaveProperty('master');
    expect(shown).not.toHaveProperty('captionSources');
    expect(shown.captions?.length).toBe(3);
  });
});

describe('captions route with a fake timedtext', () => {
  const vtt = 'WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nhello\n';
  const asked: string[] = [];
  const fetcher = (async (url: string) => {
    asked.push(String(url));
    return String(url).includes('tlang') ? new Response('', { status: 429 }) : new Response(vtt);
  }) as typeof fetch;
  const app = Fastify();
  app.setErrorHandler((err, _q, reply) => {
    const api = toApiError(err);
    return reply.code(api.status).send({ error: api.reason });
  });
  mediaRoutes(app, new MediaService('/x', async () => info, fetcher), fetcher);

  it('serves a track as WebVTT', async () => {
    const res = await app.inject('/api/captions/dQw4w9WgXcQ?lang=a.en');
    expect([res.statusCode, res.headers['content-type'], res.body]).toEqual([
      200,
      'text/vtt; charset=utf-8',
      vtt,
    ]);
    expect(asked.at(-1)).toMatch(/fmt=vtt/);
  });

  it('names what went wrong: unknown track, bad language, refused translation', async () => {
    const codes = await Promise.all(
      ['lang=zz', 'lang=en&tlang=a%26b', 'lang=en&tlang=es'].map(
        async (q) => (await app.inject(`/api/captions/dQw4w9WgXcQ?${q}`)).json().error,
      ),
    );
    expect(codes).toEqual(['not_found', 'bad_request', 'upstream']);
  });
});
