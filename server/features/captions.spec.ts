import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { Streams } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/captions.feature');

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  let server: Running;
  let streams: Streams;
  let answer: Response;
  AfterEachScenario(async () => server?.close());
  const given = (Given: (t: string, f: () => Promise<void>) => void) =>
    Given('a started Clearplay server', async () => {
      server = await startServer();
    });

  Scenario("A real video's caption track comes back as WebVTT", ({ Given, When, Then, And }) => {
    given(Given);
    When('I ask for the streams of video "dQw4w9WgXcQ"', async () => {
      streams = (await (await fetch(`${server.url}/api/streams/dQw4w9WgXcQ`)).json()) as Streams;
    });
    Then('they list an uploaded and an auto-generated caption track', () => {
      expect(streams.captions?.some((t) => !t.auto && t.id === 'en')).toBe(true);
      expect(streams.captions?.some((t) => t.auto && t.id === 'a.en')).toBe(true);
      expect(streams).not.toHaveProperty('captionSources');
    });
    And('the uploaded track comes back as WEBVTT with timed cues', async () => {
      const res = await fetch(`${server.url}/api/captions/dQw4w9WgXcQ?lang=en`);
      const text = await res.text();
      expect([res.status, res.headers.get('content-type')]).toEqual([200, 'text/vtt; charset=utf-8']);
      expect(text).toMatch(/^WEBVTT/);
      expect(text.match(/\d\d:\d\d:\d\d\.\d{3} --> /g)?.length).toBeGreaterThan(10);
      expect(text).toMatch(/strangers to love/i);
    });
  });

  Scenario('A track the video does not have is named, not empty', ({ Given, When, Then }) => {
    given(Given);
    When('I ask for the caption track "zz" of video "dQw4w9WgXcQ"', async () => {
      answer = await fetch(`${server.url}/api/captions/dQw4w9WgXcQ?lang=zz`);
    });
    Then('the answer is the reason "not_found"', async () => {
      expect([answer.status, await answer.json()]).toEqual([404, { error: 'not_found' }]);
    });
  });
});
