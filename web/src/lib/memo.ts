// Remembers the last `size` promises by key; a rejected one is forgotten so a retry refetches.
export function memo<T>(load: (key: string) => Promise<T>, size = 20): (key: string) => Promise<T> {
  const cache = new Map<string, Promise<T>>();
  return (key) => {
    const hit = cache.get(key);
    if (hit) return hit;
    const value = load(key);
    cache.set(key, value);
    if (cache.size > size) cache.delete(cache.keys().next().value as string);
    value.catch(() => cache.delete(key));
    return value;
  };
}
