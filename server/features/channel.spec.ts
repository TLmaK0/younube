import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { Card, ChannelPage, Page } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/channel.feature');
const json = async <T>(url: string): Promise<T> => (await fetch(url)).json() as Promise<T>;

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  let server: Running;
  let page: ChannelPage;
  AfterEachScenario(async () => server?.close());
  const given = (Given: (t: string, f: () => Promise<void>) => void) =>
    Given('a started Clearplay server', async () => {
      server = await startServer();
    });

  Scenario('A channel by handle shows its header and home shelves', ({ Given, When, Then, And }) => {
    given(Given);
    When('I open the channel "@NASA"', async () => {
      page = await json(`${server.url}/api/channel/@NASA`);
    });
    Then('its header says "NASA" with an avatar and a subscriber count', () => {
      expect(page.header).toMatchObject({ id: 'UCLA_DiR1FfKNvjuUpBHmylQ', name: 'NASA' });
      expect(page.header.avatar).toMatch(/^https:/);
      expect(page.header.subscribers).toMatch(/\d/);
    });
    And('its home tab has at least one shelf of cards', () => {
      expect(page.shelves?.[0]?.items.length).toBeGreaterThan(0);
    });
  });

  Scenario('The videos tab lists videos and pages on', ({ Given, When, Then, And }) => {
    given(Given);
    When('I open the "videos" tab of channel "UCLA_DiR1FfKNvjuUpBHmylQ"', async () => {
      page = await json(`${server.url}/api/channel/UCLA_DiR1FfKNvjuUpBHmylQ?tab=videos`);
    });
    Then('I get at least 10 videos', () => {
      expect(page.items.filter((c) => c.kind === 'video').length).toBeGreaterThanOrEqual(10);
    });
    And('the next page brings more videos', async () => {
      const next = await json<Page<Card>>(`${server.url}/api/channel-more?cont=${page.continuation}`);
      expect(next.items.length).toBeGreaterThanOrEqual(10);
    });
  });
});
