import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { Storyboard, Streams } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/storyboard.feature');

describeFeature(feature, ({ Scenario, AfterAllScenarios }) => {
  let server: Running;
  let streams: Streams;
  AfterAllScenarios(async () => server?.close());

  Scenario(
    "A real video's storyboard sheet comes through the proxy as an image",
    ({ Given, When, Then, And }) => {
      Given('a started Clearplay server', async () => {
        server = await startServer();
      });
      When('I ask for the streams of video "dQw4w9WgXcQ"', async () => {
        streams = (await (await fetch(`${server.url}/api/streams/dQw4w9WgXcQ`)).json()) as Streams;
      });
      Then('they carry a storyboard grid with its frame size and interval', () => {
        const sb = streams.storyboard as Storyboard;
        expect(sb.width).toBeGreaterThanOrEqual(160);
        expect(sb.cols * sb.rows).toBeGreaterThan(1);
        expect(sb.interval).toBeGreaterThan(0);
        expect(sb.sheets.length).toBeGreaterThan(1);
      });
      And('its first sheet comes back through the proxy as an image', async () => {
        const res = await fetch(server.url + streams.storyboard?.sheets[0]);
        expect(res.status).toBe(200);
        expect(res.headers.get('content-type')).toMatch(/^image\//);
        expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(1000);
      });
    },
  );
});
