import { afterEach, describe, expect, it, vi } from 'vitest';
import * as api from '../src/lib/endpoints';

afterEach(() => vi.unstubAllGlobals());

describe('endpoints', () => {
  it('build the API URLs the server serves', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (u: string) => (urls.push(u), new Response('{"items":[]}')));
    await api.searchFirst('a b', 'channel');
    await api.searchMore('t');
    await api.suggestions('a');
    await api.streamsOf('x');
    await api.videoOf('vid-1');
    await api.commentsFirst('x');
    await api.commentsMore('x', 't');
    await api.relatedMore('t');
    await api.channelOf('@NASA', 'videos');
    await api.channelMore('t');
    expect(urls).toEqual([
      '/api/search?q=a+b&type=channel',
      '/api/search?cont=t',
      '/api/suggest?q=a',
      '/api/streams/x',
      '/api/video/vid-1',
      '/api/comments/x',
      '/api/comments/x?cont=t',
      '/api/related?cont=t',
      '/api/channel/@NASA?tab=videos',
      '/api/channel-more?cont=t',
    ]);
  });
});
