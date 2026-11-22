import { afterEach, describe, expect, it } from 'vitest';
import { comments, commentsPage, replies, repliesPage, type ReplyFeed } from '../src/comments.js';
import { useYoutubeForTests } from '../src/yt/client.js';
import { toComment } from '../src/yt/comments.js';
import { fixture } from './fixtures.js';

let restore: () => void = () => undefined;
afterEach(() => restore());

const [header] = fixture('comments-header');
const replyFeed = (more: boolean): ReplyFeed => ({
  replies: fixture('replies'),
  has_continuation: more,
  getContinuation: async () => replyFeed(false),
});
// The real threads with youtubei.js's getReplies() bolted on, as the parser returns them.
const threads = () =>
  fixture('comments').map((t) => Object.assign({}, t, { getReplies: async () => replyFeed(true) }));

describe('comments', () => {
  it("maps real comment threads with YouTube's header", () => {
    const page = commentsPage({
      contents: fixture('comments'),
      header,
      has_continuation: true,
      getContinuation: async () => ({}) as never,
    });
    expect(page.count).toBe('2,4\u00a0M');
    expect(page.total).toMatch(/^[\d.]+ comentarios$/);
    expect(page.continuation).toBeDefined();
    expect(page.items[0]).toMatchObject({
      id: 'UgzKYksqeQ5gA3t0g0F4AaABAg',
      author: '@grustache4569',
      text: 'Placeholder comment number 1.',
      published: 'hace 7 años (editado)',
      replies: '736',
      pinned: false,
    });
    expect(page.items[0]?.likes).toContain('K');
  });

  it('drops threads without an id and tolerates a bare view', () => {
    expect(toComment({ comment: {} })).toBeUndefined();
    expect(
      toComment({ comment: { comment_id: 'c', author_button_a11y: '@a', reply_count: '0' } }),
    ).toMatchObject({
      author: '@a',
      text: '',
      replies: undefined,
      byOwner: false,
    });
    expect(commentsPage({ getContinuation: async () => ({}) as never })).toEqual({
      items: [],
      count: undefined,
      total: undefined,
      continuation: undefined,
    });
  });

  it('hands out a replies token only for threads that have replies and can load them', () => {
    const withLoader = commentsPage({ contents: threads(), getContinuation: async () => ({}) as never });
    expect(withLoader.items.filter((c) => c.repliesToken).length).toBe(
      withLoader.items.filter((c) => c.replies).length,
    );
    const plain = commentsPage({ contents: fixture('comments'), getContinuation: async () => ({}) as never });
    expect(plain.items.some((c) => c.repliesToken)).toBe(false);
  });
});

describe('replies', () => {
  it('maps a real replies page and keeps its continuation', async () => {
    const page = repliesPage(replyFeed(true));
    expect(page.items[0]).toMatchObject({
      text: 'Placeholder reply number 1.',
      author: '@matthewsulter7795',
    });
    expect(page.items[0]?.replies).toBeUndefined();
    const next = await replies(page.continuation as string);
    expect(next.items.length).toBe(1);
    expect(next.continuation).toBeUndefined();
    expect(repliesPage({ getContinuation: async () => replyFeed(false) })).toEqual({
      items: [],
      continuation: undefined,
    });
  });

  it("loads a thread's replies through its token, and refuses an unknown one", async () => {
    restore = useYoutubeForTests({
      getComments: async (_id: string, sort: string) => ({
        contents: sort === 'NEWEST_FIRST' ? threads().slice(1) : threads(),
        getContinuation: async () => ({}),
      }),
    });
    const top = await comments('dQw4w9WgXcQ');
    const newest = await comments('dQw4w9WgXcQ', undefined, 'newest');
    expect(newest.items[0]?.id).not.toBe(top.items[0]?.id);
    const token = top.items.find((c) => c.repliesToken)?.repliesToken as string;
    expect((await replies(token)).items[0]?.author).toBe('@matthewsulter7795');
    await expect(replies('nope')).rejects.toMatchObject({ reason: 'expired' });
    await expect(comments('dQw4w9WgXcQ', undefined, 'evil')).rejects.toMatchObject({ reason: 'bad_request' });
    await expect(comments('bad')).rejects.toMatchObject({ reason: 'bad_request' });
  });
});
