import { afterEach, describe, expect, it, vi } from 'vitest';
import * as api from '../src/lib/endpoints';

afterEach(() => vi.unstubAllGlobals());

describe('endpoints', () => {
  it('build the API URLs the server serves', async () => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (u: string) => (urls.push(u), new Response('{"items":[]}')));
    await api.searchFirst('a b', { type: 'channel' });
    await api.searchFirst('c');
    await api.searchMore('t');
    await api.suggestions('a');
    await api.streamsOf('x');
    await api.videoOf('vid-1');
    await api.commentsFirst('x');
    await api.commentsFirst('x', 'newest');
    await api.commentsMore('x', 't');
    await api.repliesOf('r');
    await api.relatedMore('t');
    await api.channelOf('@NASA', 'videos');
    await api.channelMore('t');
    await api.searchFirst('a', {}, true);
    await api.homeOf('music', true);
    await api.hashtagFirst('música');
    await api.hashtagFirst('x', true);
    await api.hashtagMore('t');
    expect(urls).toEqual([
      '/api/search?q=a+b&type=channel',
      '/api/search?q=c',
      '/api/search?cont=t',
      '/api/suggest?q=a',
      '/api/streams/x',
      '/api/video/vid-1',
      '/api/comments/x',
      '/api/comments/x?sort=newest',
      '/api/comments/x?cont=t',
      '/api/replies?cont=r',
      '/api/related?cont=t',
      '/api/channel/@NASA?tab=videos',
      '/api/channel-more?cont=t',
      '/api/search?q=a&restricted=1',
      '/api/home?chip=music&restricted=1',
      '/api/hashtag/m%C3%BAsica',
      '/api/hashtag/x?restricted=1',
      '/api/hashtag-more?cont=t',
    ]);
  });
});
