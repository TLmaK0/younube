import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { Card, Page } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/search.feature');
const json = async <T>(url: string): Promise<T> => (await fetch(url)).json() as Promise<T>;
const ADS = /ad|promoted|sponsor/i;
const seconds = (clock = '') => clock.split(':').reduce((total, part) => total * 60 + Number(part), 0);

describeFeature(feature, ({ Background, Scenario, AfterEachScenario }) => {
  void Background;
  let server: Running;
  let page: Page<Card>;
  let next: Page<Card>;
  let suggestions: string[];
  AfterEachScenario(async () => server?.close());
  const given = (Given: (t: string, f: () => Promise<void>) => void) =>
    Given('a started Clearplay server', async () => {
      server = await startServer();
    });

  Scenario('A query returns videos and no ads', ({ Given, When, Then, And }) => {
    given(Given);
    When('I search for "lofi hip hop"', async () => {
      page = await json(`${server.url}/api/search?q=lofi%20hip%20hop`);
    });
    Then('I get at least 10 videos, each with an id, a title and a thumbnail', () => {
      const videos = page.items.filter((c) => c.kind === 'video');
      expect(videos.length).toBeGreaterThanOrEqual(10);
      for (const v of videos) expect([v.id, v.title, v.thumbnail].every(Boolean)).toBe(true);
    });
    And('no result is an advert', () => {
      expect(page.items.filter((c) => !['video', 'short', 'channel', 'playlist'].includes(c.kind))).toEqual(
        [],
      );
      expect(page.items.map((c) => c.kind).join()).not.toMatch(ADS);
    });
    And('there is a continuation token', () => {
      expect(page.continuation).toMatch(/^[0-9a-f-]{36}$/);
    });
  });

  Scenario('The continuation brings more results', ({ Given, When, And, Then }) => {
    given(Given);
    When('I search for "lofi hip hop"', async () => {
      page = await json(`${server.url}/api/search?q=lofi%20hip%20hop`);
    });
    And('I ask for the next page', async () => {
      next = await json(`${server.url}/api/search?cont=${page.continuation}`);
    });
    Then('I get at least 5 more results', () => {
      expect(next.items.length).toBeGreaterThanOrEqual(5);
    });
  });

  Scenario('Filtering by channel returns channels', ({ Given, When, Then }) => {
    given(Given);
    When('I search for "NASA" filtered by "channel"', async () => {
      page = await json(`${server.url}/api/search?q=NASA&type=channel`);
    });
    Then('the first result is a channel called "NASA"', () => {
      expect(page.items[0]).toMatchObject({ kind: 'channel', name: 'NASA' });
    });
  });

  Scenario('Upload date and duration filters narrow the results', ({ Given, When, Then, And }) => {
    given(Given);
    When('I search for "gatos" uploaded this month and longer than 20 minutes', async () => {
      page = await json(`${server.url}/api/search?q=gatos&upload_date=month&duration=over_twenty_mins`);
    });
    // YouTube's "Más de 20 minutos" includes videos of exactly 20:00 (measured 2026-11-22).
    Then('I get at least 5 videos and every one lasts 20 minutes or more', () => {
      const timed = page.items.filter((c) => c.kind === 'video' && c.duration);
      expect(timed.length).toBeGreaterThanOrEqual(5);
      expect(timed.filter((v) => v.kind === 'video' && seconds(v.duration) < 20 * 60)).toEqual([]);
    });
    And('none of them was published a year ago or more', () => {
      const dates = page.items.map((c) => (c.kind === 'video' ? (c.published ?? '') : ''));
      expect(dates.filter((d) => /\d+ (a|años?)$/.test(d))).toEqual([]);
    });
  });

  Scenario('Suggestions complete a prefix', ({ Given, When, Then }) => {
    given(Given);
    When('I ask for suggestions for "lofi"', async () => {
      suggestions = await json(`${server.url}/api/suggest?q=lofi`);
    });
    Then('I get at least 3 suggestions starting with "lofi"', () => {
      expect(suggestions.filter((s) => s.startsWith('lofi')).length).toBeGreaterThanOrEqual(3);
    });
  });

  Scenario("Restricted Mode is YouTube's own filter", ({ Given, When, Then, And }) => {
    let open: string[] = [];
    let safe: string[] = [];
    const ids = (p: Page<Card>) => p.items.filter((c) => c.kind === 'video').map((c) => c.id);
    given(Given);
    When('I search for "autopsia real" with and without Restricted Mode', async () => {
      open = ids(await json(`${server.url}/api/search?q=autopsia%20real&type=video`));
      safe = ids(await json(`${server.url}/api/search?q=autopsia%20real&type=video&restricted=1`));
    });
    Then('Restricted Mode still answers videos', () => {
      expect(safe.length).toBeGreaterThan(0);
    });
    And('most unrestricted videos are missing from the restricted results', () => {
      expect(open.length).toBeGreaterThanOrEqual(10);
      expect(open.filter((id) => safe.includes(id)).length).toBeLessThan(open.length / 2);
    });
  });
});
