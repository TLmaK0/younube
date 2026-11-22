import type { Card, Page, Streams } from '../../../server/src/types';
import { query, request } from './api';

export type SearchKind = 'all' | 'video' | 'shorts' | 'channel' | 'playlist' | 'live';

export const searchFirst = (q: string, type: SearchKind) =>
  request<Page<Card>>(`/api/search${query({ q, type })}`);
export const searchMore = (cont: string) => request<Page<Card>>(`/api/search${query({ cont })}`);
export const suggestions = (q: string) => request<string[]>(`/api/suggest${query({ q })}`);
export const streamsOf = (id: string) => request<Streams>(`/api/streams/${encodeURIComponent(id)}`);
