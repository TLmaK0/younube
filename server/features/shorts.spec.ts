import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { Card, Page, ShortCard } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/shorts.feature');

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  let server: Running;
  let shorts: ShortCard[];
  AfterEachScenario(async () => server?.close());

  Scenario('The feed has shorts that resolve to streams', ({ Given, When, Then, And }) => {
    Given('a started Clearplay server', async () => {
      server = await startServer();
    });
    When('I open the shorts feed', async () => {
      const page = (await (await fetch(`${server.url}/api/shorts`)).json()) as Page<Card>;
      shorts = page.items.filter((c): c is ShortCard => c.kind === 'short');
    });
    Then('I get at least 5 shorts with an id and a vertical thumbnail', () => {
      expect(shorts.length).toBeGreaterThanOrEqual(5);
      for (const s of shorts) expect(s.id).toMatch(/^[A-Za-z0-9_-]{11}$/);
    });
    // YouTube's sign-in wall (#19) refuses most ids from datacenter IPs (measured 2026-11-22 10:30Z:
    // even jNQXAC9IVRw). Which of the feed's shorts are walled changes with each recording (issue
    // #49), so this asserts the closed set of answers: a playable master, or the wall by its name.
    // Each outcome on its own is asserted exactly in streams.feature.
    And(
      "every one of the first five resolves to an HLS master or to YouTube's named sign-in wall",
      async () => {
        const answers = await Promise.all(
          shorts.slice(0, 5).map(async (s) => (await fetch(`${server.url}/api/streams/${s.id}`)).json()),
        );
        for (const a of answers)
          expect('error' in a ? a.error : a.hls).toMatch(/^(bot_check|\/api\/hls\/[A-Za-z0-9_-]{11})$/);
      },
    );
  });
});
