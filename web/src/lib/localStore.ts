import { read, write, type Store } from './prefs';

// A value kept in this browser (search history, the queue, hidden videos, Restricted Mode) that
// several components read at once: one source, change listeners, and storage that may throw.
export interface LocalStore<T> {
  get(): T;
  set(next: T): void;
  update(fn: (current: T) => T): void;
  subscribe(listener: () => void): () => void;
}

function parse<T>(raw: string | null, fallback: T, valid: (v: unknown) => v is T): T {
  try {
    const value: unknown = raw === null ? fallback : JSON.parse(raw);
    return valid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function localStore<T>(
  key: string,
  fallback: T,
  valid: (v: unknown) => v is T,
  storage: () => Store | undefined,
): LocalStore<T> {
  let value = parse(read(storage(), key), fallback, valid);
  const listeners = new Set<() => void>();
  const set = (next: T) => {
    write(storage(), key, JSON.stringify((value = next)));
    listeners.forEach((l) => l());
  };
  return {
    get: () => value,
    set,
    update: (fn) => set(fn(value)),
    subscribe: (listener) => (listeners.add(listener), () => void listeners.delete(listener)),
  };
}

export const isStringList = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');
