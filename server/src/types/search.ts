// The search filters of YouTube's "Filtros de búsqueda" dialog, measured on youtube.com
// (es-ES, 2026-11-22) and named as youtubei.js 18.3.0 names them in `search(query, filters)`.
export type SearchType = 'video' | 'shorts' | 'channel' | 'playlist' | 'movie';
export type SearchDuration = 'under_three_mins' | 'three_to_twenty_mins' | 'over_twenty_mins';
export type UploadDate = 'today' | 'week' | 'month' | 'year';
export type SearchFeature =
  | 'live'
  | '4k'
  | 'hd'
  | 'subtitles'
  | 'creative_commons'
  | '360'
  | 'vr180'
  | '3d'
  | 'hdr'
  | 'location'
  | 'purchased';
export type Prioritize = 'relevance' | 'popularity';

export interface SearchFilters {
  type?: SearchType;
  duration?: SearchDuration;
  upload_date?: UploadDate;
  features?: SearchFeature[];
  prioritize?: Prioritize;
}
