import { badRequest } from '../errors.js';
import type { ChannelRef, VideoCard } from '../types.js';

// What a browser sends is checked before it is stored: ids by shape, strings bounded, only known
// fields kept. A malformed body is a 400, never a corrupted state file.
const VIDEO = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL = /^UC[A-Za-z0-9_-]{22}$/;

const s = (v: unknown, max = 300): string | undefined =>
  typeof v === 'string' ? v.slice(0, max) : undefined;
const https = (v: unknown): string | undefined =>
  typeof v === 'string' && v.startsWith('https://') ? v.slice(0, 600) : undefined;
const obj = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {};

export function channelRef(body: unknown): ChannelRef {
  const b = obj(body);
  if (typeof b.id !== 'string' || !CHANNEL.test(b.id)) throw badRequest();
  return { id: b.id, name: s(b.name) ?? '', avatar: https(b.avatar), verified: b.verified === true };
}

function videoId(v: unknown): string {
  if (typeof v !== 'string' || !VIDEO.test(v)) throw badRequest();
  return v;
}

const optionalChannel = (v: unknown) => (v === undefined ? undefined : channelRef(v));

export function videoCard(body: unknown): VideoCard {
  const b = obj(body);
  const id = videoId(b.id);
  return {
    kind: 'video',
    id,
    title: s(b.title) ?? '',
    thumbnail: https(b.thumbnail) ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    duration: s(b.duration, 20),
    views: s(b.views, 60),
    published: s(b.published, 60),
    live: b.live === true,
    channel: optionalChannel(b.channel),
  };
}

export function title(body: unknown): string {
  const t = s(obj(body).title, 150)?.trim();
  if (!t) throw badRequest();
  return t;
}
