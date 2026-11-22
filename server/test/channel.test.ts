import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { feedPage, parseTab } from '../src/channel.js';
import { loadConfig } from '../src/config.js';
import { featuredVideo, toChannelHeader, toShelves } from '../src/yt/channel.js';
import { fixture } from './fixtures.js';

const data = JSON.parse(readFileSync(new URL('./fixtures/channel.json', import.meta.url), 'utf8')) as {
  items: unknown[];
  home: unknown[];
};
const [header, meta] = data.items;

describe('channel mapping on a real getChannel', () => {
  it('reads the header: name, avatar, banner, handle, subscribers, videos, description', () => {
    const h = toChannelHeader('UCLA_DiR1FfKNvjuUpBHmylQ', header, meta);
    expect(h).toMatchObject({
      id: 'UCLA_DiR1FfKNvjuUpBHmylQ',
      name: 'NASA',
      handle: '@NASA',
      description: 'Placeholder channel description.',
    });
    expect(h.subscribers).toMatch(/suscriptores/);
    expect(h.videos).toMatch(/vídeos/);
    expect(h.avatar).toMatch(/^https:\/\/yt3/);
    expect(h.banner).toMatch(/^https:\/\//);
  });

  it('falls back to metadata when the header is missing', () => {
    expect(toChannelHeader('UCx', undefined, meta)).toMatchObject({
      name: 'NASA',
      description: 'Placeholder channel description.',
    });
  });

  it('turns the home tab into titled shelves and finds the featured video', () => {
    const shelves = toShelves(data.home);
    expect(shelves.map((s) => s.title)).toEqual(['Artemis III', 'Artemis II Mission Coverage']);
    expect(shelves[0]?.items.length).toBe(3);
    expect(featuredVideo(data.home)?.id).toBe('61S764A-TKo');
    expect(featuredVideo([])).toBeUndefined();
  });
});

describe('channel feeds and routes without the network', () => {
  it('pages a tab feed and keeps a continuation only when there is one', () => {
    const feed = { videos: fixture('search'), has_continuation: true, getContinuation: async () => feed };
    expect(feedPage(feed).continuation).toBeDefined();
    expect(feedPage({ getContinuation: async () => feed })).toEqual({ items: [], continuation: undefined });
  });

  it('accepts only known tabs', () => {
    expect(parseTab('shorts')).toBe('shorts');
    expect(parseTab('../x')).toBe('home');
  });

  it('refuses refs that are neither a channel id nor a handle, and unknown continuations', async () => {
    const app = await buildApp(loadConfig({ WEB_DIST: '/nonexistent' }));
    expect((await app.inject('/api/channel/not%20a%20handle')).json()).toEqual({ error: 'bad_request' });
    expect((await app.inject('/api/channel-more?cont=x')).json()).toEqual({ error: 'expired' });
  });
});
