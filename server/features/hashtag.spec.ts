import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { HashtagPage } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/hashtag.feature');

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  let server: Running;
  let res: Response;
  let page: HashtagPage;
  AfterEachScenario(async () => server?.close());
  const given = (Given: (t: string, f: () => Promise<void>) => void) =>
    Given('a started Clearplay server', async () => {
      server = await startServer();
    });

  Scenario('A hashtag lists its videos', ({ Given, When, Then, And }) => {
    given(Given);
    When('I open the hashtag "music"', async () => {
      res = await fetch(`${server.url}/api/hashtag/music`);
      page = (await res.json()) as HashtagPage;
    });
    Then('the page is titled "#music" with a count of videos', () => {
      expect(res.status).toBe(200);
      expect(page.title).toBe('#music');
      expect(page.subtitle).toMatch(/\d/);
    });
    And('it lists at least 10 videos, each with an id, a title and a thumbnail', () => {
      const videos = page.items.filter((c) => c.kind === 'video');
      expect(videos.length).toBeGreaterThanOrEqual(10);
      for (const v of videos) expect([v.id, v.title, v.thumbnail].every(Boolean)).toBe(true);
    });
  });

  Scenario('A malformed hashtag is refused with a reason', ({ Given, When, Then }) => {
    given(Given);
    When('I open the hashtag "not a tag"', async () => {
      res = await fetch(`${server.url}/api/hashtag/not%20a%20tag`);
    });
    Then('the answer is 400 with the reason "bad_request"', async () => {
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: 'bad_request' });
    });
  });
});
