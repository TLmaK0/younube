import { copyFileSync, existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { describe as outbound, seamFetch, type Fetch } from '../src/upstream/fetch.js';
import { requestKey } from '../src/upstream/key.js';
import type { UpstreamMode } from '../src/upstream/settings.js';
import { load, toResponse } from '../src/upstream/store.js';

const committed = new URL('../fixtures/upstream/placeholder.png', import.meta.url);

function scratch(): string {
  const dir = mkdtempSync(join(tmpdir(), 'upstream-'));
  copyFileSync(committed, join(dir, 'placeholder.png'));
  return dir;
}

// A live service that counts its calls; `answers` maps a URL to its body (and content type).
function liveService(answers: Record<string, [string | Uint8Array, string?, number?]>) {
  const calls: string[] = [];
  const live: Fetch = async (input) => {
    const url = String(input instanceof Request ? input.url : input);
    calls.push(url);
    const [body, type = 'application/json', status = 200] = answers[url] ?? ['nope', 'text/plain', 404];
    return new Response(body, { status, headers: { 'content-type': type, 'x-dropped': '1' } });
  };
  return { live, calls };
}

const never: Fetch = async () => {
  throw new Error('replay touched the network');
};
const seam = (mode: UpstreamMode, dir: string, live = never) => seamFetch({ mode, dir }, live);

describe('the upstream seam for HTTP', () => {
  it('is the live fetch itself in live mode', () => {
    expect(seam('live', '/x')).toBe(never);
  });

  it('records once, then replays the same answer without the network', async () => {
    const dir = scratch();
    const { live, calls } = liveService({ 'https://www.youtube.com/a': ['{"ok":1}'] });
    const record = seam('record', dir, live);
    expect(await (await record('https://www.youtube.com/a')).json()).toEqual({ ok: 1 });
    expect(await (await record(new URL('https://www.youtube.com/a'))).json()).toEqual({ ok: 1 });
    expect(calls).toEqual(['https://www.youtube.com/a']);
    const replayed = await seam('replay', dir)('https://www.youtube.com/a');
    expect([
      replayed.status,
      replayed.headers.get('content-type'),
      replayed.headers.has('x-dropped'),
    ]).toEqual([200, 'application/json', false]);
    expect(await replayed.json()).toEqual({ ok: 1 });
  });

  it('keeps media bytes exact, and a 4xx is recorded like any answer', async () => {
    const dir = scratch();
    const bytes = new Uint8Array([0, 255, 71, 64, 17]);
    const { live } = liveService({ 'https://r.googlevideo.com/s': [bytes, 'video/mp2t'] });
    await seam('record', dir, live)('https://r.googlevideo.com/s');
    await seam('record', dir, live)('https://www.youtube.com/missing');
    const replay = seam('replay', dir);
    expect(new Uint8Array(await (await replay('https://r.googlevideo.com/s')).arrayBuffer())).toEqual(bytes);
    expect((await replay('https://www.youtube.com/missing')).status).toBe(404);
  });

  it('asks the live service once for the same request made twice at the same time', async () => {
    const { live, calls } = liveService({ 'https://www.youtube.com/b': ['{}'] });
    const record = seam('record', scratch(), live);
    await Promise.all([record('https://www.youtube.com/b'), record('https://www.youtube.com/b')]);
    expect(calls).toHaveLength(1);
  });

  it('never freezes a throttled answer into a recording: the recording run goes red', async () => {
    const dir = scratch();
    const { live } = liveService({ 'https://www.youtube.com/c': ['slow down', 'text/plain', 429] });
    await expect(seam('record', dir, live)('https://www.youtube.com/c')).rejects.toThrow(/answered 429/);
    expect(load(dir, requestKey({ method: 'GET', url: 'https://www.youtube.com/c' }))).toBeUndefined();
  });

  it('fails an unrecorded request in replay with its key, logged, and never reaches the network', async () => {
    const res = await seam('replay', scratch())('https://www.youtube.com/youtubei/v1/search', {
      method: 'POST',
      body: '{"query":"never recorded"}',
    });
    const key = requestKey({
      method: 'POST',
      url: 'https://www.youtube.com/youtubei/v1/search',
      body: '{"query":"never recorded"}',
    });
    expect(res.status).toBe(502);
    expect(res.headers.get('x-upstream-unrecorded')).toBe(key.id);
    expect(await res.text()).toBe(
      `unrecorded upstream request ${key.id}: POST www.youtube.com/youtubei/v1/search {"query":"never recorded","safety":false}`,
    );
  });

  it('answers an unrecorded image with the committed placeholder, and only an image', async () => {
    const replay = seam('replay', scratch());
    for (const url of [
      'https://i.ytimg.com/vi/x/hq.jpg',
      'https://i9.ytimg.com/sb/x',
      'https://yt3.ggpht.com/a',
      'https://yt3.googleusercontent.com/a',
    ]) {
      const res = await replay(url);
      expect([res.status, res.headers.get('content-type')]).toEqual([200, 'image/png']);
    }
    expect((await replay('https://r.googlevideo.com/s')).status).toBe(502);
  });
});

describe('what the seam reads from a request', () => {
  it('takes the method, URL, string body and Range from a Request and its init', () => {
    const request = new Request('https://www.youtube.com/youtubei/v1/next?alt=json', {
      method: 'POST',
      body: 'x',
    });
    expect(outbound(request, { body: '{"a":1}', headers: { range: 'bytes=1-2' } })).toEqual({
      method: 'POST',
      url: 'https://www.youtube.com/youtubei/v1/next?alt=json',
      body: '{"a":1}',
      range: 'bytes=1-2',
    });
    expect(outbound('https://i.ytimg.com/a')).toEqual({
      method: 'GET',
      url: 'https://i.ytimg.com/a',
      body: undefined,
      range: undefined,
    });
  });

  it('replays an answer without a body as one', () => {
    expect(toResponse({ key: 'k', status: 204, headers: {} }).body).toBeNull();
    expect(existsSync(committed)).toBe(true);
  });
});
