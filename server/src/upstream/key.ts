import { createHash } from 'node:crypto';
import { scrubIp } from './scrub.js';

/** One outbound request, as the seam sees it. */
export interface Outbound {
  method: string;
  url: string;
  body?: string;
  range?: string;
}

/** `text` is the normalised request; `id` its hash, which names the recording. */
export interface RequestKey {
  id: string;
  host: string;
  text: string;
}

// Query parameters a client makes up per request (googlevideo's request number and buffer
// health, the playback nonce): they never change the answer, so they never enter the key.
const VOLATILE = new Set(['rn', 'rbuf', 'cpn']);

interface Context {
  client?: { clientName?: string };
  user?: { enableSafetyMode?: boolean };
}

function query(url: URL): string {
  const kept = [...url.searchParams].filter(([name]) => !VOLATILE.has(name));
  kept.sort(([a, av], [b, bv]) => a.localeCompare(b) || av.localeCompare(bv));
  return new URLSearchParams(kept).toString();
}

// InnerTube's `context` carries this session's visitor id, client build, screen and time zone.
// Only what changes YouTube's answer is kept: which client asked, and Restricted Mode.
function innertube(body: { context?: Context }): object {
  const { context, ...rest } = body;
  return { ...rest, client: context?.client?.clientName, safety: context?.user?.enableSafetyMode === true };
}

function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (!value || typeof value !== 'object') return value;
  const entries = Object.entries(value).sort(([a], [b]) => a.localeCompare(b));
  return Object.fromEntries(entries.map(([k, v]) => [k, sorted(v)]));
}

function parsed(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

export function normalBody(body: string): string {
  const json = parsed(body);
  return json && typeof json === 'object' ? JSON.stringify(sorted(innertube(json))) : body;
}

export function keyOf(host: string, text: string): RequestKey {
  return { id: createHash('sha256').update(text).digest('hex').slice(0, 24), host, text };
}

// The key is computed on the scrubbed URL (issue #51): the same request names the same recording
// whichever IP the capture was made from, and a replayed URL, which carries the fake one, finds it.
export function requestKey(req: Outbound): RequestKey {
  const url = new URL(scrubIp(req.url));
  const parts = [
    req.method.toUpperCase(),
    `${url.host}${url.pathname}`,
    query(url),
    req.range && `range=${req.range}`,
    req.body && normalBody(req.body),
  ];
  return keyOf(url.host, parts.filter(Boolean).join(' '));
}
