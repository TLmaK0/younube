// Small, total readers over InnerTube nodes. Nodes are untyped JSON-like trees whose shape YouTube
// changes without notice, so every reader returns undefined instead of throwing.

export type Node = Record<string, unknown>;

export function isNode(value: unknown): value is Node {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function at(value: unknown, ...path: (string | number)[]): unknown {
  return path.reduce<unknown>(
    (cur, key) => (isNode(cur) || Array.isArray(cur) ? (cur as Node)[key] : undefined),
    value,
  );
}

export function text(value: unknown): string | undefined {
  if (typeof value === 'string') return value || undefined;
  const inner = at(value, 'text');
  return typeof inner === 'string' && inner ? inner : undefined;
}

export function str(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

export function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

// The first `key` found anywhere below `value`, depth first.
export function deepFind(value: unknown, key: string): unknown {
  if (Array.isArray(value)) return firstDefined(value, (v) => deepFind(v, key));
  if (!isNode(value)) return undefined;
  if (key in value) return value[key];
  return firstDefined(Object.values(value), (v) => deepFind(v, key));
}

function firstDefined(values: unknown[], fn: (v: unknown) => unknown): unknown {
  for (const v of values) {
    const found = fn(v);
    if (found !== undefined) return found;
  }
  return undefined;
}

// The URL of the largest image in a list of {url,width}. Protocol-relative URLs get https.
export function bestImage(images: unknown): string | undefined {
  const sorted = list(images)
    .filter(isNode)
    .sort((a, b) => Number(b.width ?? 0) - Number(a.width ?? 0));
  const url = str(sorted[0]?.url);
  return url?.startsWith('//') ? `https:${url}` : url;
}

// The first defined value: keeps fallback chains out of a function's cyclomatic complexity.
export function first<T>(...values: (T | undefined)[]): T | undefined {
  return values.find((v) => v !== undefined);
}
