import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { CommentsPage, VideoDetails } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/watch.feature');
const json = async <T>(url: string): Promise<T> => (await fetch(url)).json() as Promise<T>;

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  let server: Running;
  let details: VideoDetails;
  let comments: CommentsPage;
  AfterEachScenario(async () => server?.close());

  Scenario('A real video has details, related videos and comments', ({ Given, When, Then, And }) => {
    Given('a started Clearplay server', async () => {
      server = await startServer();
    });
    When('I open the video "dQw4w9WgXcQ"', async () => {
      details = await json(`${server.url}/api/video/dQw4w9WgXcQ`);
    });
    Then('it has a title, a channel with an id and a description', () => {
      expect(details.title).toMatch(/Never Gonna Give You Up/);
      expect(details.channel.id).toMatch(/^UC/);
      expect(details.description.length).toBeGreaterThan(20);
    });
    And('it carries the id it was opened with', () => {
      expect(details.id).toBe('dQw4w9WgXcQ');
    });
    And("it names its largest thumbnail, the player's poster", () => {
      // YouTube answers either the jpg or the webp of the same image (both measured 2026-11-22)
      expect(details.thumbnail).toMatch(/^https:\/\/i\.ytimg\.com\/vi(_webp)?\/dQw4w9WgXcQ\/maxresdefault\./);
    });
    And('it has at least 5 related items, none of them an advert', () => {
      expect(details.related.length).toBeGreaterThanOrEqual(5);
      expect(
        details.related.filter((c) => !['video', 'short', 'channel', 'playlist'].includes(c.kind)),
      ).toEqual([]);
    });
    And('its comments page has at least 5 comments, all with an author and most with text', async () => {
      comments = await json(`${server.url}/api/comments/dQw4w9WgXcQ`);
      expect(comments.items.length).toBeGreaterThanOrEqual(5);
      for (const c of comments.items) expect(c.author).toMatch(/\S/);
      // an image-only comment has no text (measured: 1 of 20 on this video)
      expect(comments.items.filter((c) => c.text).length / comments.items.length).toBeGreaterThanOrEqual(0.8);
    });
    And('the next comments page brings more comments', async () => {
      const next = await json<CommentsPage>(
        `${server.url}/api/comments/dQw4w9WgXcQ?cont=${comments.continuation}`,
      );
      expect(next.items.length).toBeGreaterThanOrEqual(5);
      expect(next.items[0]?.id).not.toBe(comments.items[0]?.id);
    });
  });
});
