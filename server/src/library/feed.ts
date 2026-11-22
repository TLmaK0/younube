import type { ChannelRef, VideoCard } from '../types.js';
import { channel } from '../channel.js';
import { TtlCache } from '../media/cache.js';
import { ageSeconds } from './age.js';

const cache = new TtlCache<VideoCard[]>(10 * 60_000);

async function latest(c: ChannelRef): Promise<VideoCard[]> {
  const page = await channel(c.id, 'videos').catch(() => undefined);
  const videos = (page?.items ?? []).filter((x): x is VideoCard => x.kind === 'video');
  return videos.map((v) => ({
    ...v,
    channel: { ...c, ...v.channel, id: c.id, name: c.name, avatar: c.avatar ?? v.channel?.avatar },
  }));
}

// The newest uploads of every subscribed channel, merged newest first. A channel that fails to
// load is left out of this round instead of failing the whole feed.
export function subscriptionFeed(subs: ChannelRef[]): Promise<VideoCard[]> {
  const key = subs.map((s) => s.id).join(',');
  return cache.get(key, async () => {
    const lists = await Promise.all(subs.slice(0, 60).map((c) => cache.get(c.id, () => latest(c))));
    return lists.flat().sort((a, b) => ageSeconds(a.published) - ageSeconds(b.published));
  });
}
