import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { requestKey, type Outbound, type RequestKey } from './key.js';
import { isMaster, mediaUris, pinMaster } from './pin.js';
import type { UpstreamSettings } from './settings.js';
import { load, save, toRecording, toResponse, type Recording } from './store.js';

export type Fetch = typeof fetch;
type Input = Parameters<Fetch>[0];

interface Recorder {
  dir: string;
  live: Fetch;
  self: Fetch;
  pending: Map<string, Promise<Recording>>;
}

const rangeOf = (request: Request, init: RequestInit) =>
  new Headers(init.headers ?? request.headers).get('range') ?? undefined;

// youtubei.js calls fetch(Request, init) with the body in `init`; our own code fetch(url, init).
export function describe(input: Input, init: RequestInit = {}): Outbound {
  const request = input instanceof Request ? input : new Request(String(input));
  return {
    method: init.method ?? request.method,
    url: request.url,
    body: typeof init.body === 'string' ? init.body : undefined,
    range: rangeOf(request, init),
  };
}

// Thumbnails, avatars and storyboard sheets are never compared pixel by pixel, so in replay an
// image nobody recorded gets ONE committed placeholder. Anything else unrecorded is an error.
const IMAGE_HOSTS = [/^i\d?\.ytimg\.com$/, /\.ggpht\.com$/, /^yt3\.googleusercontent\.com$/];

function unrecorded(dir: string, key: RequestKey): Response {
  if (IMAGE_HOSTS.some((re) => re.test(key.host)))
    return new Response(readFileSync(join(dir, 'placeholder.png')), {
      headers: { 'content-type': 'image/png' },
    });
  const what = `unrecorded upstream request ${key.id}: ${key.text.slice(0, 300)}`;
  console.error(`UPSTREAM=replay: ${what}`);
  return new Response(what, { status: 502, headers: { 'x-upstream-unrecorded': key.id } });
}

async function fetchOk(self: Fetch, url: string): Promise<string> {
  const res = await self(url);
  if (!res.ok) throw new Error(`recording ${url}: HTTP ${res.status}`);
  return res.text();
}

// The pinned rendition is recorded whole, six requests at a time (pin.ts says why).
async function recordRendition(self: Fetch, playlist: string): Promise<void> {
  const uris = mediaUris(await fetchOk(self, playlist), playlist);
  for (let i = 0; i < uris.length; i += 6)
    await Promise.all(uris.slice(i, i + 6).map((u) => fetchOk(self, u)));
}

async function pinned(self: Fetch, recording: Recording): Promise<Recording> {
  const { text, playlists } = pinMaster(recording.text ?? '');
  for (const playlist of playlists) await recordRendition(self, playlist);
  return { ...recording, text };
}

// A throttled or failing answer is never frozen into a fixture: the recording run goes red instead.
async function recordLive(r: Recorder, out: Outbound, key: RequestKey, args: [Input, RequestInit?]) {
  const res = await r.live(...args);
  if (res.status === 429 || res.status >= 500)
    throw new Error(`upstream answered ${res.status} while recording ${key.text.slice(0, 200)}`);
  const recording = toRecording(key, res, Buffer.from(await res.arrayBuffer()));
  const kept = isMaster(new URL(out.url)) ? await pinned(r.self, recording) : recording;
  save(r.dir, key, kept);
  return kept;
}

function recordOnce(r: Recorder, out: Outbound, key: RequestKey, args: [Input, RequestInit?]) {
  const running =
    r.pending.get(key.id) ?? recordLive(r, out, key, args).finally(() => r.pending.delete(key.id));
  r.pending.set(key.id, running);
  return running;
}

// The one door every outbound HTTP request goes through. A recording always answers first, so a
// recording run stays consistent with itself (a continuation token is followed in the same capture
// it came from); replay never goes further than the recordings.
export function seamFetch(settings: UpstreamSettings, live: Fetch): Fetch {
  if (settings.mode === 'live') return live;
  const recorder: Recorder = { dir: settings.dir, live, self: (i, n) => seam(i, n), pending: new Map() };
  const seam: Fetch = async (...args: [Input, RequestInit?]) => {
    const out = describe(...args);
    const key = requestKey(out);
    const recorded = load(settings.dir, key);
    if (recorded) return toResponse(recorded);
    if (settings.mode === 'replay') return unrecorded(settings.dir, key);
    return toResponse(await recordOnce(recorder, out, key, args));
  };
  return seam;
}
