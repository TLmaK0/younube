import { readFileSync } from 'node:fs';

// Real captures, trimmed; each file's `_captured` says where and when.
export function fixture(name: string): unknown[] {
  const file = new URL(`./fixtures/${name}.json`, import.meta.url);
  return (JSON.parse(readFileSync(file, 'utf8')) as { items: unknown[] }).items;
}
