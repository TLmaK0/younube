import type { Card, ChannelPage, ChannelSort, FeedTab, Page, Post } from '../../../server/src/types';
import { query, request } from './api';

const refPath = (ref: string) => encodeURIComponent(ref).replace('%40', '@');

// One tab of a channel; "latest" is YouTube's default and stays out of the URL.
export const channelTab = (ref: string, tab: FeedTab, sort: ChannelSort = 'latest') =>
  request<ChannelPage>(
    `/api/channel/${refPath(ref)}${query({ tab, sort: sort === 'latest' ? undefined : sort })}`,
  );
export const channelPosts = (ref: string) => request<Page<Post>>(`/api/channel-posts/${refPath(ref)}`);
export const channelPostsMore = (cont: string) =>
  request<Page<Post>>(`/api/channel-posts-more${query({ cont })}`);
export const channelSearch = (ref: string, q: string) =>
  request<Page<Card>>(`/api/channel-search/${refPath(ref)}${query({ q })}`);
