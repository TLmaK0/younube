import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import type { Card, ChannelPage, Page, Post } from '../src/types.js';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/channel.feature');
const json = async <T>(url: string): Promise<T> => (await fetch(url)).json() as Promise<T>;
const NASA = 'UCLA_DiR1FfKNvjuUpBHmylQ';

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
    And('its "Other NASA Channels" shelf lists channels with a name, an avatar and subscribers', () => {
      const shelf = page.shelves?.find((s) => s.title === 'Other NASA Channels');
      const channels = (shelf?.items ?? []).filter((c) => c.kind === 'channel');
      expect(channels.length).toBeGreaterThanOrEqual(5);
      for (const c of channels)
        expect(c).toMatchObject({
          name: expect.stringMatching(/\S/),
          avatar: expect.stringMatching(/^https:/),
          subscribers: expect.stringMatching(/suscriptores/),
        });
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

  Scenario(
    'The home tab carries the About dialog, the verified badge and the tabs',
    ({ Given, When, Then, And }) => {
      given(Given);
      When('I open the channel "@NASA"', async () => {
        page = await json(`${server.url}/api/channel/@NASA`);
      });
      Then('the header is verified and lists the "posts" tab', () => {
        expect(page.header).toMatchObject({ verified: true, searchable: true });
        expect(page.header.tabs).toEqual(expect.arrayContaining(['home', 'videos', 'posts']));
      });
      And('its About has links, a joined date and a total view count', () => {
        const about = page.header.about ?? { links: [] };
        expect(about.links.length).toBeGreaterThan(0);
        expect(about.links.map((l) => l.url).join(' ')).toMatch(
          /^https?:\/\/(?!www\.youtube\.com\/redirect)/,
        );
        expect(about).toMatchObject({
          joined: expect.stringMatching(/\d{4}/),
          views: expect.stringMatching(/\d/),
        });
      });
    },
  );

  Scenario("The posts tab lists the channel's posts", ({ Given, When, Then }) => {
    let posts: Page<Post>;
    given(Given);
    When('I open the posts of channel "UCLA_DiR1FfKNvjuUpBHmylQ"', async () => {
      posts = await json(`${server.url}/api/channel-posts/${NASA}`);
    });
    Then('I get at least 1 post with its text and its likes', () => {
      expect(posts.items.length).toBeGreaterThanOrEqual(1);
      expect(posts.items[0]).toMatchObject({ author: 'NASA', text: expect.stringMatching(/\w/) });
      expect(posts.items[0]?.likes).toMatch(/\d/);
    });
  });

  Scenario('A search inside the channel finds its videos', ({ Given, When, Then }) => {
    let found: Page<Card>;
    given(Given);
    When('I search "artemis" inside channel "UCLA_DiR1FfKNvjuUpBHmylQ"', async () => {
      found = await json(`${server.url}/api/channel-search/${NASA}?q=artemis`);
    });
    Then('I get at least 5 videos', () => {
      expect(found.items.filter((c) => c.kind === 'video').length).toBeGreaterThanOrEqual(5);
    });
  });

  Scenario('The popular sort changes the first video of the videos tab', ({ Given, When, Then }) => {
    let latest: ChannelPage;
    given(Given);
    When(
      'I open the "videos" tab of channel "UCLA_DiR1FfKNvjuUpBHmylQ" sorted by "latest" and by "popular"',
      async () => {
        latest = await json(`${server.url}/api/channel/${NASA}?tab=videos&sort=latest`);
        page = await json(`${server.url}/api/channel/${NASA}?tab=videos&sort=popular`);
      },
    );
    Then('both are sortable and their first videos differ', () => {
      expect([latest.sortable, page.sortable]).toEqual([true, true]);
      expect(page.items[0]?.id).toBeDefined();
      expect(page.items[0]?.id).not.toBe(latest.items[0]?.id);
    });
  });
});
