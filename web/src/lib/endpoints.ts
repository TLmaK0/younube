import type {
  Card,
  ChannelPage,
  HashtagPage,
  ChannelTab,
  Comment,
  CommentSort,
  CommentsPage,
  Page,
  PlaylistDetails,
  SearchFilters,
  Streams,
  VideoCard,
  VideoDetails,
} from '../../../server/src/types';
import { query, request } from './api';
import { memo } from './memo';
import { filterQuery } from './searchFilters';

// Restricted Mode rides on the listings that honour it (search, home, hashtags) as restricted=1.
const safe = (restricted?: boolean) => (restricted ? '1' : undefined);

export const searchFirst = (q: string, filters: SearchFilters = {}, restricted?: boolean) =>
  request<Page<Card>>(`/api/search${query({ q, ...filterQuery(filters), restricted: safe(restricted) })}`);
export const searchMore = (cont: string) => request<Page<Card>>(`/api/search${query({ cont })}`);
export const suggestions = (q: string) => request<string[]>(`/api/suggest${query({ q })}`);
export const streamsOf = (id: string) => request<Streams>(`/api/streams/${encodeURIComponent(id)}`);
export const videoOf = memo((id: string) => request<VideoDetails>(`/api/video/${encodeURIComponent(id)}`));
export const commentsFirst = (id: string, sort: CommentSort = 'top') =>
  request<CommentsPage>(`/api/comments/${encodeURIComponent(id)}${sort === 'top' ? '' : query({ sort })}`);
export const commentsMore = (id: string, cont: string) =>
  request<CommentsPage>(`/api/comments/${encodeURIComponent(id)}${query({ cont })}`);
export const repliesOf = (cont: string) => request<Page<Comment>>(`/api/replies${query({ cont })}`);
export const relatedMore = (cont: string) => request<Page<Card>>(`/api/related${query({ cont })}`);
export const channelOf = (ref: string, tab: ChannelTab) =>
  request<ChannelPage>(`/api/channel/${encodeURIComponent(ref).replace('%40', '@')}${query({ tab })}`);
export const channelMore = (cont: string) => request<Page<Card>>(`/api/channel-more${query({ cont })}`);
export const subscriptionFeed = () => request<VideoCard[]>('/api/feed/subscriptions');
export const playlistOf = memo((id: string) =>
  request<PlaylistDetails>(`/api/playlist/${encodeURIComponent(id)}`),
);
export const playlistMore = (cont: string) => request<Page<Card>>(`/api/playlist-more${query({ cont })}`);
export type HomeChip = 'all' | 'music' | 'gaming' | 'news' | 'sports' | 'live' | 'learning';
export const homeOf = (chip: HomeChip, restricted?: boolean) =>
  request<Page<Card>>(`/api/home${query({ chip, restricted: safe(restricted) })}`);
export const hashtagFirst = (tag: string, restricted?: boolean) =>
  request<HashtagPage>(`/api/hashtag/${encodeURIComponent(tag)}${query({ restricted: safe(restricted) })}`);
export const hashtagMore = (cont: string) => request<Page<Card>>(`/api/hashtag-more${query({ cont })}`);
export const shortsFeed = memo(() => request<Page<Card>>('/api/shorts'));
