import type {
  Prioritize,
  SearchDuration,
  SearchFeature,
  SearchFilters,
  SearchType,
  UploadDate,
} from './types.js';

// What the API accepts, as a whitelist: anything else is dropped, never passed to InnerTube.
const types: SearchType[] = ['video', 'shorts', 'channel', 'playlist', 'movie'];
const durations: SearchDuration[] = ['under_three_mins', 'three_to_twenty_mins', 'over_twenty_mins'];
const dates: UploadDate[] = ['today', 'week', 'month', 'year'];
const priorities: Prioritize[] = ['relevance', 'popularity'];
const features: SearchFeature[] = [
  'live',
  '4k',
  'hd',
  'subtitles',
  'creative_commons',
  '360',
  'vr180',
  '3d',
  'hdr',
  'location',
  'purchased',
];

export interface FilterQuery {
  type?: string;
  duration?: string;
  upload_date?: string;
  features?: string;
  prioritize?: string;
}

const one = <T extends string>(allowed: T[], raw?: string): T | undefined =>
  allowed.find((value) => value === raw);

function many(raw?: string): SearchFeature[] | undefined {
  const picked = features.filter((f) => (raw ?? '').split(',').includes(f));
  return picked.length ? picked : undefined;
}

export function parseFilters(q: FilterQuery): SearchFilters {
  const parsed: SearchFilters = {
    type: one(types, q.type),
    duration: one(durations, q.duration),
    upload_date: one(dates, q.upload_date),
    features: many(q.features),
    prioritize: one(priorities, q.prioritize),
  };
  return Object.fromEntries(Object.entries(parsed).filter(([, v]) => v !== undefined));
}
