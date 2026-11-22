import type { Direction } from './spatial';

// What a TV remote sends. Android TV WebViews deliver the D-pad as arrow keys and OK as Enter;
// Back arrives as Escape, GoBack or BrowserBack depending on the WebView (Backspace on a keyboard).
export type TvKey = Direction | 'ok' | 'back' | 'playPause' | 'forward' | 'rewind';

const keys = new Map<string, TvKey>(
  Object.entries({
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    Enter: 'ok',
    Escape: 'back',
    Backspace: 'back',
    GoBack: 'back',
    BrowserBack: 'back',
    MediaPlayPause: 'playPause',
    MediaPlay: 'playPause',
    MediaPause: 'playPause',
    MediaFastForward: 'forward',
    MediaTrackNext: 'forward',
    MediaRewind: 'rewind',
    MediaTrackPrevious: 'rewind',
  } satisfies Record<string, TvKey>),
);

export function tvKey(key: string): TvKey | undefined {
  return keys.get(key);
}

export function isDirection(key: TvKey | undefined): key is Direction {
  return key === 'up' || key === 'down' || key === 'left' || key === 'right';
}
