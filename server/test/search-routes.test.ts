import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { isRestricted, toPage } from '../src/search.js';
import { parseFilters } from '../src/searchFilters.js';
import { fixture } from './fixtures.js';

const app = () => buildApp(loadConfig({ WEB_DIST: '/nonexistent' }));

describe('search routes without the network', () => {
  it('refuses an empty query with a reason code', async () => {
    const res = await (await app()).inject('/api/search?q=%20');
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: 'bad_request' });
  });

  it('answers 410 expired for an unknown continuation', async () => {
    const res = await (await app()).inject('/api/search?cont=nope');
    expect(res.json()).toEqual({ error: 'expired' });
  });

  it('suggests nothing for an empty prefix', async () => {
    expect((await (await app()).inject('/api/suggest?q=')).json()).toEqual([]);
  });
});

describe('search pages', () => {
  it('maps results and keeps a continuation only when there is one', () => {
    const fake = { results: fixture('search'), has_continuation: true, getContinuation: async () => fake };
    const page = toPage(fake);
    expect(page.items.length).toBeGreaterThan(5);
    expect(page.continuation).toBeDefined();
    expect(toPage({ getContinuation: async () => fake })).toEqual({ items: [], continuation: undefined });
  });

  it('turns Restricted Mode on only for restricted=1', () => {
    expect(isRestricted('1')).toBe(true);
    expect(isRestricted('true')).toBe(false);
    expect(isRestricted(undefined)).toBe(false);
  });

  it('accepts only known filters and drops the rest', () => {
    expect(parseFilters({ type: 'channel' })).toEqual({ type: 'channel' });
    expect(parseFilters({ type: 'evil', duration: 'forever', features: 'nope' })).toEqual({});
    expect(
      parseFilters({
        upload_date: 'month',
        duration: 'over_twenty_mins',
        features: 'hd,evil,4k',
        prioritize: 'popularity',
      }),
    ).toEqual({
      upload_date: 'month',
      duration: 'over_twenty_mins',
      features: ['4k', 'hd'],
      prioritize: 'popularity',
    });
  });
});
