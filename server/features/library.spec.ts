import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { Library, VideoCard } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/library.feature');
const json = async <T>(url: string, init?: RequestInit): Promise<T> =>
  (await fetch(url, init)).json() as Promise<T>;

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  let server: Running;
  AfterEachScenario(async () => server?.close());
  const library = () => json<Library>(`${server.url}/api/library`);

  Scenario(
    "A subscription survives a restart and brings its channel's videos",
    ({ Given, When, Then, And }) => {
      Given('a started Clearplay server with an empty library', async () => {
        server = await startServer();
        expect((await library()).subscriptions).toEqual([]);
      });
      When('I subscribe to the channel "UCLA_DiR1FfKNvjuUpBHmylQ" called "NASA"', async () => {
        const body = JSON.stringify({ id: 'UCLA_DiR1FfKNvjuUpBHmylQ', name: 'NASA' });
        await fetch(`${server.url}/api/subscriptions`, {
          method: 'POST',
          body,
          headers: { 'content-type': 'application/json' },
        });
      });
      Then('the library lists "NASA" among the subscriptions', async () => {
        expect((await library()).subscriptions.map((s) => s.name)).toEqual(['NASA']);
      });
      And('after restarting the server it is still listed', async () => {
        const stateFile = server.stateFile;
        await server.close();
        server = await startServer(stateFile);
        expect((await library()).subscriptions.map((s) => s.id)).toEqual(['UCLA_DiR1FfKNvjuUpBHmylQ']);
      });
      And('the subscriptions feed has at least 10 of its videos', async () => {
        const feed = await json<VideoCard[]>(`${server.url}/api/feed/subscriptions`);
        expect(
          feed.filter((v) => v.channel?.id === 'UCLA_DiR1FfKNvjuUpBHmylQ').length,
        ).toBeGreaterThanOrEqual(10);
      });
      When('I unsubscribe from "UCLA_DiR1FfKNvjuUpBHmylQ"', async () => {
        await fetch(`${server.url}/api/subscriptions/UCLA_DiR1FfKNvjuUpBHmylQ`, { method: 'DELETE' });
      });
      Then('the library has no subscriptions', async () => {
        expect((await library()).subscriptions).toEqual([]);
      });
    },
  );
});
