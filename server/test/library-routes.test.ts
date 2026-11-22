import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

const app = () =>
  buildApp(
    loadConfig({ WEB_DIST: '/nonexistent', STATE_FILE: join(mkdtempSync(join(tmpdir(), 'lr-')), 's.json') }),
  );
const video = { id: 'aaaaaaaaaaa', title: 'T' };

describe('library routes', () => {
  it('round-trips every list through HTTP', async () => {
    const a = await app();
    const post = (url: string, payload: object) => a.inject({ method: 'POST', url, payload });
    await post('/api/subscriptions', { id: 'UCLA_DiR1FfKNvjuUpBHmylQ', name: 'NASA' });
    await post('/api/history', video);
    await post('/api/library/watch-later', video);
    await post('/api/library/liked', video);
    const created = (await post('/api/playlists', { title: 'Mix' })).json();
    const pid = created.playlists[0].id;
    await post(`/api/playlists/${pid}/videos`, video);
    const lib = (await a.inject('/api/library')).json();
    expect([
      lib.subscriptions.length,
      lib.history.length,
      lib.watchLater.length,
      lib.liked.length,
      lib.playlists[0].videos.length,
    ]).toEqual([1, 1, 1, 1, 1]);
    for (const url of [
      '/api/subscriptions/UCLA_DiR1FfKNvjuUpBHmylQ',
      '/api/history/aaaaaaaaaaa',
      '/api/library/watch-later/aaaaaaaaaaa',
      `/api/playlists/${pid}/videos/aaaaaaaaaaa`,
      `/api/playlists/${pid}`,
      '/api/history',
    ])
      await a.inject({ method: 'DELETE', url });
    const empty = (await a.inject('/api/library')).json();
    expect([empty.subscriptions, empty.history, empty.watchLater, empty.playlists]).toEqual([[], [], [], []]);
  });

  it('answers 400 to malformed bodies and 404 to unknown lists', async () => {
    const a = await app();
    expect((await a.inject({ method: 'POST', url: '/api/history', payload: { id: 'x' } })).json()).toEqual({
      error: 'bad_request',
    });
    expect((await a.inject({ method: 'POST', url: '/api/library/nope', payload: video })).statusCode).toBe(
      404,
    );
    expect((await a.inject({ method: 'DELETE', url: '/api/library/nope/x' })).statusCode).toBe(404);
  });

  it('serves an empty subscription feed without any network', async () => {
    expect((await (await app()).inject('/api/feed/subscriptions')).json()).toEqual([]);
  });
});
