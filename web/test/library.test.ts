import { afterEach, describe, expect, it, vi } from 'vitest';
import { cardOf, has, libraryApi } from '../src/lib/library';

afterEach(() => vi.unstubAllGlobals());

describe('library client', () => {
  it('sends each change to its route with a JSON body when there is one', async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      async (u: string, init: RequestInit) => (
        calls.push(`${init?.method ?? 'GET'} ${u} ${init?.body ?? ''}`), new Response('{}')
      ),
    );
    const v = { kind: 'video' as const, id: 'aaaaaaaaaaa', title: 'T', thumbnail: '', live: false };
    await libraryApi.read();
    await libraryApi.subscribe({ id: 'UCx', name: 'N' });
    await libraryApi.unsubscribe('UCx');
    await libraryApi.watched(v);
    await libraryApi.forget('aaaaaaaaaaa');
    await libraryApi.clearHistory();
    await libraryApi.add('liked', v);
    await libraryApi.remove('watch-later', 'aaaaaaaaaaa');
    await libraryApi.createPlaylist('Mix');
    await libraryApi.deletePlaylist('p');
    await libraryApi.addToPlaylist('p', v);
    await libraryApi.removeFromPlaylist('p', 'aaaaaaaaaaa');
    expect(calls.map((c) => c.split(' ').slice(0, 2).join(' '))).toEqual([
      'GET /api/library',
      'POST /api/subscriptions',
      'DELETE /api/subscriptions/UCx',
      'POST /api/history',
      'DELETE /api/history/aaaaaaaaaaa',
      'DELETE /api/history',
      'POST /api/library/liked',
      'DELETE /api/library/watch-later/aaaaaaaaaaa',
      'POST /api/playlists',
      'DELETE /api/playlists/p',
      'POST /api/playlists/p/videos',
      'DELETE /api/playlists/p/videos/aaaaaaaaaaa',
    ]);
    expect(calls[8]).toContain('{"title":"Mix"}');
  });

  it('turns watch details into a storable card and checks membership', () => {
    const card = cardOf({
      id: 'aaaaaaaaaaa',
      title: 'T',
      description: '',
      live: false,
      relative: 'hace 1 d',
      channel: { id: 'UCx', name: 'N', subscribers: '1' },
      related: [],
    });
    expect(card).toMatchObject({
      id: 'aaaaaaaaaaa',
      published: 'hace 1 d',
      channel: { id: 'UCx', name: 'N' },
    });
    expect(card.channel).not.toHaveProperty('subscribers');
    expect(has([{ id: 'a' }], 'a')).toBe(true);
    expect(has(undefined, 'a')).toBe(false);
  });
});
