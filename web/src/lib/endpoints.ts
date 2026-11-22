import type {
  Card,
  ChannelPage,
  ChannelTab,
  CommentsPage,
  Page,
  PlaylistDetails,
  Streams,
  VideoCard,
  VideoDetails,
} from '../../../server/src/types';
import { query, request } from './api';
import { memo } from './memo';

export type SearchKind = 'all' | 'video' | 'shorts' | 'channel' | 'playlist' | 'live';

export const searchFirst = (q: string, type: SearchKind) =>
  request<Page<Card>>(`/api/search${query({ q, type })}`);
export const searchMore = (cont: string) => request<Page<Card>>(`/api/search${query({ cont })}`);
export const suggestions = (q: string) => request<string[]>(`/api/suggest${query({ q })}`);
export const streamsOf = (id: string) => request<Streams>(`/api/streams/${encodeURIComponent(id)}`);
export const videoOf = memo((id: string) => request<VideoDetails>(`/api/video/${encodeURIComponent(id)}`));
export const commentsFirst = (id: string) => request<CommentsPage>(`/api/comments/${encodeURIComponent(id)}`);
export const commentsMore = (id: string, cont: string) =>
  request<CommentsPage>(`/api/comments/${encodeURIComponent(id)}${query({ cont })}`);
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
export const homeOf = (chip: HomeChip) => request<Page<Card>>(`/api/home${query({ chip })}`);
export const shortsFeed = memo(() => request<Page<Card>>('/api/shorts'));
