import { useMemo, useRef, type RefObject } from 'react';
import type { Storyboard, Streams, VideoCard, VideoDetails } from '../../../server/src/types';
import { parseChapters, toSegments, type Segment } from '../lib/chapters';
import { usePlayerSession } from './playerSession';
import { useCaptions, type CaptionsControl } from './useCaptions';
import { useFullscreen } from './useFullscreen';
import { useHls, type HlsControl } from './useHls';
import { useAutoNext, usePlayerActions, usePlayerShortcuts, type ControlActions } from './usePlayerActions';
import { usePlayerNav, type PlayerNav } from './usePlayerNav';
import { useVideoState, type VideoState } from './useVideoState';
import { useVolumeMemory } from './useVolumeMemory';

export interface PlayerInput {
  streams: Streams;
  details?: VideoDetails;
  mini: boolean;
}

export interface PlayerModel {
  video: RefObject<HTMLVideoElement>;
  box: RefObject<HTMLDivElement>;
  hls: HlsControl;
  state: VideoState;
  full: boolean;
  act: ControlActions;
  captions: CaptionsControl;
  segments: Segment[];
  storyboard?: Storyboard;
  mini: boolean;
  nav: PlayerNav;
  endScreen: boolean;
  related: VideoCard[];
}

// Chapters as YouTube marks them (yt-dlp, else InnerTube's markers), else the description's
// timestamps read with YouTube's rules.
const fromDetails = (details?: VideoDetails) =>
  details?.chapters ?? parseChapters(details?.description ?? '');
const chaptersOf = (streams: Streams, details?: VideoDetails) => streams.chapters ?? fromDetails(details);

function useSegments(streams: Streams, details: VideoDetails | undefined, duration: number): Segment[] {
  return useMemo(() => toSegments(chaptersOf(streams, details), duration), [streams, details, duration]);
}

const relatedOf = (details?: VideoDetails) =>
  (details?.related ?? []).filter((c): c is VideoCard => c.kind === 'video' && !c.live);

function useMedia(streams: Streams) {
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const hls = useHls(video, streams);
  const state = useVideoState(video);
  const { full, toggle } = useFullscreen(box);
  useVolumeMemory(video);
  return { video, box, hls, state, full, toggle };
}

export function usePlayer({ streams, details, mini }: PlayerInput): PlayerModel {
  const media = useMedia(streams);
  const session = usePlayerSession();
  const nav = usePlayerNav(mini);
  const captions = useCaptions(streams, media.state.time);
  const act = usePlayerActions(media.video, media.toggle, session, nav);
  usePlayerShortcuts(media.video, act, captions.toggle, mini);
  const endScreen = useAutoNext(media.state.ended, session, nav);
  const segments = useSegments(streams, details, media.state.duration);
  const extra = { act, captions, segments, mini, nav, endScreen, related: relatedOf(details) };
  return { ...media, ...extra, storyboard: streams.storyboard };
}
