import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { Streams } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/streams.feature');
const uris = (text: string) => text.split('\n').filter((l) => l && !l.startsWith('#'));

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  let server: Running;
  let streams: Streams;
  let master: string;
  let variant: string;
  AfterEachScenario(async () => server?.close());
  const given = (Given: (t: string, f: () => Promise<void>) => void) =>
    Given('a started Clearplay server', async () => {
      server = await startServer();
    });
  const when = (When: (t: string, f: () => Promise<void>) => void) =>
    When('I ask for the streams of video "dQw4w9WgXcQ"', async () => {
      streams = (await (await fetch(`${server.url}/api/streams/dQw4w9WgXcQ`)).json()) as Streams;
    });

  Scenario("A video's HLS master and a segment come through the proxy", ({ Given, When, Then, And }) => {
    given(Given);
    when(When);
    Then('I get an HLS master', async () => {
      expect(streams).toMatchObject({ id: 'dQw4w9WgXcQ', hls: '/api/hls/dQw4w9WgXcQ', live: false });
      expect(streams.audio).toMatch(/^\/api\/proxy\?u=/);
      expect(streams).not.toHaveProperty('master');
      master = await (await fetch(server.url + streams.hls)).text();
    });
    And('every URI in the master points at our proxy', () => {
      expect(master).toMatch(/^#EXTM3U/);
      expect(uris(master).length).toBeGreaterThanOrEqual(3);
      for (const u of uris(master)) expect(u).toMatch(/^\/api\/proxy\?u=/);
      expect(master).not.toMatch(/URI="https:/);
    });
    And('a variant playlist fetched through the proxy also points at our proxy', async () => {
      variant = await (await fetch(server.url + uris(master)[0])).text();
      expect(uris(variant).length).toBeGreaterThan(5);
      for (const u of uris(variant)) expect(u).toMatch(/^\/api\/proxy\?u=/);
    });
    And('the first segment of that variant comes back as bytes', async () => {
      const res = await fetch(server.url + uris(variant)[0]);
      expect(res.status).toBe(200);
      expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(1000);
    });
  });

  Scenario('The proxy honours Range requests', ({ Given, When, Then }) => {
    given(Given);
    when(When);
    Then('the audio stream answers bytes 0-1023 through the proxy with status 206', async () => {
      const res = await fetch(server.url + streams.audio, { headers: { range: 'bytes=0-1023' } });
      expect(res.status).toBe(206);
      expect(res.headers.get('content-type')).toMatch(/audio\//);
      expect((await res.arrayBuffer()).byteLength).toBe(1024);
    });
  });

  Scenario(
    'A video behind YouTube\'s sign-in wall is named, never "unavailable"',
    ({ Given, When, Then }) => {
      let res: Response;
      given(Given);
      When('I ask for the streams of the walled video "jNQXAC9IVRw"', async () => {
        res = await fetch(`${server.url}/api/streams/jNQXAC9IVRw`);
      });
      Then('the answer is 403 with the reason "bot_check"', async () => {
        expect([res.status, await res.json()]).toEqual([403, { error: 'bot_check' }]);
      });
    },
  );
});
