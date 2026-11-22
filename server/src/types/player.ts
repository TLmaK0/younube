// What the player needs beyond the media itself: captions and the seek-preview storyboard
// (chapters share the watch page's Chapter type).

/** One caption track. `id` is the language for an uploaded track and `a.<lang>` for YouTube's
 * auto-generated one, the same convention YouTube's own timedtext uses. */
export interface CaptionTrack {
  id: string;
  lang: string;
  auto: boolean;
}

/** A storyboard: sprite sheets of `cols` x `rows` frames of `width` x `height`, one frame every
 * `interval` seconds, every sheet already pointing at our proxy. */
export interface Storyboard {
  width: number;
  height: number;
  cols: number;
  rows: number;
  interval: number;
  sheets: string[];
}
