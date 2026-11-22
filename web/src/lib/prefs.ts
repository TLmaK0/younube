// Per-browser conveniences (theme, language, guide state). Storage can throw in private windows,
// so every access is guarded and the app renders with defaults without it.
export type Theme = 'dark' | 'light';
// YouTube's "Aspecto": follow the device, or force dark or light.
export type Appearance = 'device' | Theme;

export interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function read(store: Store | undefined, key: string): string | null {
  try {
    return store?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

export function write(store: Store | undefined, key: string, value: string): void {
  try {
    store?.setItem(key, value);
  } catch {
    // a convenience, not state: losing it is acceptable
  }
}

export function pickAppearance(stored: string | null): Appearance {
  return stored === 'dark' || stored === 'light' ? stored : 'device';
}

export function resolveTheme(appearance: Appearance, prefersLight: boolean): Theme {
  if (appearance !== 'device') return appearance;
  return prefersLight ? 'light' : 'dark';
}

// "1"/"0" flags (autoplay, captions on) and bounded numbers (volume) with a default.
export function readFlag(store: Store | undefined, key: string, fallback: boolean): boolean {
  const value = read(store, key);
  return value === null ? fallback : value === '1';
}

export function readNumber(store: Store | undefined, key: string, fallback: number): number {
  const value = Number(read(store, key) ?? NaN);
  return Number.isFinite(value) && value >= 0 && value <= 1 ? value : fallback;
}
