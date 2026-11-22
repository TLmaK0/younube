// A video the player is on or will go to, with the queue (playlist) it plays from.
export interface Target {
  id: string;
  list?: string;
}

export const watchUrl = (t: Target): string => `/watch?v=${t.id}${t.list ? `&list=${t.list}` : ''}`;

const targetKey = (t?: Target) => (t ? `${t.id}|${t.list ?? ''}` : '');

export const sameTarget = (a?: Target, b?: Target): boolean => targetKey(a) === targetKey(b);

// Where `i` (the miniplayer) leaves the watch page for: back where the user came from inside
// Clearplay, or home when the watch page was the first one opened.
export function leaveWatch(historyState: unknown): -1 | '/' {
  const idx = (historyState as { idx?: number } | null)?.idx ?? 0;
  return idx > 0 ? -1 : '/';
}
