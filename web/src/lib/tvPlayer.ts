import type { Card, ChannelCard, Streams, VideoCard } from '../../../server/src/types';
import { clamp } from './time';
import type { TvKey } from './tvKeys';

// What the remote does on the TV player. OK and play/pause toggle, left/right and the media
// seek keys jump 10 s, up shows the controls, down opens the "up next" row. While that row is
// open the arrows and OK move through it; up or Back close it.
export type PlayerCommand = 'toggle' | 'back10' | 'fwd10' | 'controls' | 'related' | 'closeRelated';

type Keymap = Partial<Record<TvKey, PlayerCommand>>;

const media: Keymap = { playPause: 'toggle', rewind: 'back10', forward: 'fwd10' };
const watching: Keymap = {
  ...media,
  ok: 'toggle',
  left: 'back10',
  right: 'fwd10',
  up: 'controls',
  down: 'related',
};
const browsing: Keymap = { ...media, up: 'closeRelated', back: 'closeRelated' };

export function playerCommand(key: TvKey | undefined, relatedOpen: boolean): PlayerCommand | undefined {
  return key && (relatedOpen ? browsing : watching)[key];
}

export const SEEK_STEP = 10;

/** Where a 10 s jump lands; a live stream (no finite duration) is not capped at the end. */
export function seekTarget(time: number, delta: number, duration: number): number {
  const end = Number.isFinite(duration) && duration > 0 ? duration : Math.max(time + delta, 0);
  return clamp(time + delta, 0, end);
}

// The cards a TV row shows: playable videos (live only on the live row) and channels. Shorts and
// playlists have no 10-foot page of their own yet.
export function tvCards(cards: Card[], live = false): (VideoCard | ChannelCard)[] {
  return cards.filter(
    (c): c is VideoCard | ChannelCard =>
      c.kind === 'channel' || (c.kind === 'video' && (live ? c.live : !!c.duration || c.live)),
  );
}

/** The first related video that is not a live stream: what autoplay opens next. */
export function nextVideo(related: Card[]): string | undefined {
  return related.find((c) => c.kind === 'video' && !c.live)?.id;
}

/** Whether the player has a picture to play: YouTube sometimes hands out audio-only formats. */
export const playable = (streams: Streams): boolean => !!(streams.hls || streams.progressive);
