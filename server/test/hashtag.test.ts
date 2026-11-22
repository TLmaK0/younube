import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { hashtag, moreHashtag, parseTag, toHashtagPage, type HashtagFeed } from '../src/hashtag.js';
import { useYoutubeForTests } from '../src/yt/client.js';
import { fixture } from './fixtures.js';

let restore: () => void = () => undefined;
afterEach(() => restore());

const recorded = () => fixture('hashtag')[0] as Omit<HashtagFeed, 'getContinuation'>;
const feedOf = (more: boolean): HashtagFeed => {
  const feed: HashtagFeed = { ...recorded(), has_continuation: more, getContinuation: async () => feed };
  return feed;
};

describe('hashtag pages', () => {
  it('maps the recorded header and grid', () => {
    const page = toHashtagPage('music', feedOf(false));
    expect(page.title).toBe('#music');
    expect(page.subtitle).toMatch(/vídeos/);
    expect(page.items.map((c) => c.kind)).toEqual(['video', 'video']);
    expect(page.continuation).toBeUndefined();
  });

  it('falls back to the older header and to the tag itself', () => {
    const old = {
      header: { hashtag: '#old', hashtag_info_text: '3 vídeos' },
      getContinuation: async () => old,
    };
    expect(toHashtagPage('old', old)).toMatchObject({ title: '#old', subtitle: '3 vídeos', items: [] });
    const bare = { getContinuation: async () => bare };
    expect(toHashtagPage('bare', bare)).toMatchObject({ title: '#bare', subtitle: undefined });
  });

  it('accepts letters of any script, digits and underscores, with or without the #', () => {
    expect(parseTag('#música_2')).toBe('música_2');
    expect(() => parseTag('a b')).toThrow('bad_request');
    expect(() => parseTag('')).toThrow('bad_request');
  });

  it('pages through continuations and answers expired for an unknown token', async () => {
    restore = useYoutubeForTests({ getHashtag: async () => feedOf(true) });
    const page = await hashtag('music');
    expect(page.continuation).toBeDefined();
    expect((await moreHashtag(String(page.continuation))).items).toHaveLength(2);
    await expect(moreHashtag('nope')).rejects.toThrow('expired');
  });

  it('turns a hashtag YouTube does not know into not_found', async () => {
    restore = useYoutubeForTests({ getHashtag: async () => Promise.reject(new Error('gone')) });
    const res = await (await buildApp(loadConfig({ WEB_DIST: '/nonexistent' }))).inject('/api/hashtag/zzz');
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: 'not_found' });
  });
});
