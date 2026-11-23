import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { RequestKey } from './key.js';

/** One recorded answer. Textual bodies stay readable (`zcat <file>`); media bytes are base64. */
export interface Recording {
  key: string;
  status: number;
  headers: Record<string, string>;
  text?: string;
  base64?: string;
}

// The headers the app reads from an upstream answer (the proxy passes these on to the browser).
const KEPT = ['content-type', 'content-range', 'accept-ranges', 'cache-control'];
const TEXTUAL = /json|text|mpegurl|xml|javascript/i;

const file = (dir: string, key: RequestKey) => join(dir, 'recordings', key.host, `${key.id}.json.gz`);

export function load(dir: string, key: RequestKey): Recording | undefined {
  const path = file(dir, key);
  if (!existsSync(path)) return undefined;
  return JSON.parse(gunzipSync(readFileSync(path)).toString('utf8')) as Recording;
}

export function save(dir: string, key: RequestKey, recording: Recording): void {
  const path = file(dir, key);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, gzipSync(JSON.stringify(recording, null, 1)));
}

export function toRecording(key: RequestKey, res: Response, bytes: Buffer): Recording {
  const headers = Object.fromEntries(
    KEPT.filter((h) => res.headers.has(h)).map((h) => [h, String(res.headers.get(h))]),
  );
  const textual = TEXTUAL.test(headers['content-type'] ?? '');
  const body = textual ? { text: bytes.toString('utf8') } : { base64: bytes.toString('base64') };
  return { key: key.text, status: res.status, headers, ...body };
}

export function toResponse(recording: Recording): Response {
  const body = recording.text ?? Buffer.from(recording.base64 ?? '', 'base64');
  const empty = [204, 304].includes(recording.status);
  return new Response(empty ? null : body, { status: recording.status, headers: recording.headers });
}
