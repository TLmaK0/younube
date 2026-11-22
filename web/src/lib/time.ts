// 75 → "1:15", 3725 → "1:02:05", like YouTube's player clock.
export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

// "1:02:05" → 3725, "0:30" → 30 (timestamps in descriptions, chapters and WebVTT).
export function toSeconds(stamp: string): number {
  return stamp.split(':').reduce((total, part) => total * 60 + Number(part), 0);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

// Key → action for the player, YouTube's own shortcuts.
export type PlayerAction =
  | 'toggle'
  | 'back10'
  | 'fwd10'
  | 'back5'
  | 'fwd5'
  | 'volUp'
  | 'volDown'
  | 'mute'
  | 'fullscreen'
  | 'theater'
  | 'captions'
  | 'miniplayer';

const keymap: Record<string, PlayerAction> = {
  k: 'toggle',
  ' ': 'toggle',
  j: 'back10',
  l: 'fwd10',
  ArrowLeft: 'back5',
  ArrowRight: 'fwd5',
  ArrowUp: 'volUp',
  ArrowDown: 'volDown',
  m: 'mute',
  f: 'fullscreen',
  t: 'theater',
  c: 'captions',
  i: 'miniplayer',
};

export function actionFor(key: string): PlayerAction | undefined {
  return keymap[key.length === 1 ? key.toLowerCase() : key];
}
