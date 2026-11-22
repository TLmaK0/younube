import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { morePlaylist, playlist } from '../src/playlist.js';
import { useYoutubeForTests } from '../src/yt/client.js';
import { toPlaylist } from '../src/yt/playlist.js';
import { fixture } from './fixtures.js';

let restore: () => void = () => undefined;
afterEach(() => restore());

describe('playlist mapping on a real getPlaylist().info', () => {
  it('reads title, owner, count, views and update date', () => {
    const p = toPlaylist('PLx', fixture('playlist')[0], []);
    expect(p).toMatchObject({
      id: 'PLx',
      title: 'Vídeos de música populares',
      owner: { id: 'UC-9-kyTW8ZkZNDHQJ6FgpwQ', name: 'Música' },
      count: '182 vídeos',
    });
    expect(p.views).toMatch(/visualizaciones/);
    expect(p.updated).toMatch(/Actualizado/);
    expect(p.thumbnail).toMatch(/^https:\/\/i\.ytimg/);
    expect(toPlaylist('PLy', undefined, []).owner).toBeUndefined();
  });
});

describe('playlist over a fake InnerTube', () => {
  it('lists items and pages on', async () => {
    const feed = {
      info: fixture('playlist')[0],
      items: fixture('search'),
      has_continuation: true,
      getContinuation: async () => ({ items: fixture('search'), getContinuation: async () => feed }),
    };
    restore = useYoutubeForTests({ getPlaylist: async () => feed });
    const p = await playlist('PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI');
    expect(p.items.length).toBeGreaterThan(5);
    expect((await morePlaylist(p.continuation as string)).continuation).toBeUndefined();
  });

  it('calls a playlist YouTube refuses not_found, and refuses bad ids and continuations', async () => {
    restore = useYoutubeForTests({ getPlaylist: async () => Promise.reject(new Error('gone')) });
    await expect(playlist('PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI')).rejects.toMatchObject({
      reason: 'not_found',
    });
    const app = await buildApp(loadConfig({ WEB_DIST: '/nonexistent' }));
    expect((await app.inject('/api/playlist/..%2Fx')).json()).toEqual({ error: 'bad_request' });
    expect((await app.inject('/api/playlist-more?cont=x')).json()).toEqual({ error: 'expired' });
  });
});
