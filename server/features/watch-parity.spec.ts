import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { Chapter, Comment, CommentsPage, Page, VideoCard, VideoDetails } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/watch-parity.feature');
const json = async <T>(url: string): Promise<T> => (await fetch(url)).json() as Promise<T>;

describeFeature(feature, ({ Scenario, AfterEachScenario }) => {
  let server: Running;
  let top: CommentsPage;
  let newest: CommentsPage;
  let threaded: Comment;
  let replies: Page<Comment>;
  let details: VideoDetails;
  AfterEachScenario(async () => server?.close());
  const given = (Given: (t: string, f: () => Promise<void>) => void) =>
    Given('a started Clearplay server', async () => {
      server = await startServer();
    });

  Scenario("Comments come with YouTube's total and can be sorted by newest", ({ Given, When, Then, And }) => {
    given(Given);
    When('I open the comments of "dQw4w9WgXcQ" sorted by "top" and by "newest"', async () => {
      top = await json(`${server.url}/api/comments/dQw4w9WgXcQ?sort=top`);
      newest = await json(`${server.url}/api/comments/dQw4w9WgXcQ?sort=newest`);
    });
    Then('both pages say how many comments there are, as "N comentarios"', () => {
      expect(top.total).toMatch(/^[\d.]+ comentarios$/);
      expect(newest.total).toMatch(/^[\d.]+ comentarios$/);
    });
    And('the newest page starts with a comment published minutes, hours or days ago', () => {
      expect(newest.items[0]?.published).toMatch(/segundos?|minutos?|horas?|días?/);
    });
    And('the two pages start with different comments', () => {
      expect(newest.items[0]?.id).toBeDefined();
      expect(newest.items[0]?.id).not.toBe(top.items[0]?.id);
    });
  });

  Scenario("A comment's replies can be expanded and paged", ({ Given, When, Then, And }) => {
    given(Given);
    When('I open the comments of "dQw4w9WgXcQ"', async () => {
      top = await json(`${server.url}/api/comments/dQw4w9WgXcQ`);
    });
    Then('a comment with replies carries a replies token', () => {
      threaded = top.items.find((c) => c.replies && c.repliesToken) as Comment;
      expect(threaded?.replies).toMatch(/\d/);
    });
    And('opening its replies brings at least 1 reply with an author', async () => {
      replies = await json(`${server.url}/api/replies?cont=${threaded.repliesToken}`);
      expect(replies.items.length).toBeGreaterThanOrEqual(1);
      for (const r of replies.items) expect(r.author).toMatch(/\S/);
      expect(replies.continuation).toBeDefined();
    });
    And('the next replies page brings other replies', async () => {
      const next = await json<Page<Comment>>(`${server.url}/api/replies?cont=${replies.continuation}`);
      expect(next.items.length).toBeGreaterThanOrEqual(1);
      expect(next.items.map((c) => c.id)).not.toContain(replies.items[0]?.id);
    });
  });

  Scenario(
    'Related cards carry their views and age, and the description its hashtags',
    ({ Given, When, Then, And }) => {
      given(Given);
      When('I open the video "dQw4w9WgXcQ"', async () => {
        details = await json(`${server.url}/api/video/dQw4w9WgXcQ`);
      });
      Then('at least 80 % of its related videos have views and an age', () => {
        const videos = details.related.filter((c): c is VideoCard => c.kind === 'video');
        const full = videos.filter((v) => v.views && v.published);
        expect(videos.length).toBeGreaterThanOrEqual(5);
        expect(full.length / videos.length).toBeGreaterThanOrEqual(0.8);
      });
      And('it has the hashtags YouTube shows next to the views', () => {
        expect(details.hashtags).toContain('#RickAstleyNever');
      });
    },
  );

  Scenario('A video with chapters lists them', ({ Given, When, Then }) => {
    given(Given);
    When('I open the video "rfscVS0vtbw"', async () => {
      details = await json(`${server.url}/api/video/rfscVS0vtbw`);
    });
    Then('it has at least 2 chapters, each with a title and a start in seconds', () => {
      const chapters = details.chapters as Chapter[];
      expect(chapters.length).toBeGreaterThanOrEqual(2);
      for (const c of chapters) expect([c.title, typeof c.start]).toEqual([expect.any(String), 'number']);
      expect(chapters.map((c) => c.start).slice(0, 2)).toEqual([0, expect.any(Number)]);
      expect(Math.max(...chapters.map((c) => c.start))).toBeGreaterThan(0);
    });
  });
});
