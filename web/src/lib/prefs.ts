// Per-browser conveniences (theme, language, guide state). Storage can throw in private windows,
// so every access is guarded and the app renders with defaults without it.
export type Theme = 'dark' | 'light';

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

export function pickTheme(stored: string | null, prefersLight: boolean): Theme {
  if (stored === 'dark' || stored === 'light') return stored;
  return prefersLight ? 'light' : 'dark';
}
