import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { PlaylistDetails } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/playlist.feature');

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  let server: Running;
  let page: PlaylistDetails;
  AfterEachScenario(async () => server?.close());

  Scenario('A real playlist lists its videos', ({ Given, When, Then, And }) => {
    Given('a started Clearplay server', async () => {
      server = await startServer();
    });
    When('I open the playlist "PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI"', async () => {
      page = (await (
        await fetch(`${server.url}/api/playlist/PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI`)
      ).json()) as PlaylistDetails;
    });
    Then('it has a title and an owner', () => {
      expect(page.title.length).toBeGreaterThan(0);
      expect(page.owner?.id).toMatch(/^UC/);
    });
    And('it lists at least 5 videos', () => {
      expect(page.items.filter((c) => c.kind === 'video').length).toBeGreaterThanOrEqual(5);
    });
  });
});
