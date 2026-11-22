import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { Card, Page, VideoCard } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/home.feature');

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  let server: Running;
  let videos: VideoCard[];
  AfterEachScenario(async () => server?.close());

  Scenario('A topic chip returns a grid of videos', ({ Given, When, Then, And }) => {
    Given('a started Clearplay server', async () => {
      server = await startServer();
    });
    When('I open the home chip "music"', async () => {
      const page = (await (await fetch(`${server.url}/api/home?chip=music`)).json()) as Page<Card>;
      videos = page.items.filter((c): c is VideoCard => c.kind === 'video');
    });
    Then('I get at least 12 videos, each with a duration and an age', () => {
      expect(videos.length).toBeGreaterThanOrEqual(12);
      expect(videos.filter((x) => x.duration && x.published).length).toBeGreaterThanOrEqual(12);
    });
    And('none of them repeats', () => {
      expect(new Set(videos.map((x) => x.id)).size).toBe(videos.length);
    });
  });
});
