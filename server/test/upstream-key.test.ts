import { describe, expect, it } from 'vitest';
import { normalBody, requestKey } from '../src/upstream/key.js';
import { upstreamSettings } from '../src/upstream/settings.js';

// Two InnerTube sessions differ in visitor id, client build and screen; YouTube's answer does not.
const session = (visitorData: string, safety = false, clientName = 'WEB') =>
  JSON.stringify({
    query: 'lofi',
    context: {
      client: { clientName, clientVersion: visitorData, visitorData, screenWidthPoints: visitorData.length },
      user: { enableSafetyMode: safety },
    },
  });
const search = (body: string) =>
  requestKey({
    method: 'post',
    url: 'https://www.youtube.com/youtubei/v1/search?prettyPrint=false&alt=json',
    body,
  });

describe('the request key', () => {
  it('drops the volatile InnerTube context, so two sessions ask the same question', () => {
    expect(search(session('Cgt1')).id).toBe(search(session('Cgt2-other')).id);
    expect(search(session('Cgt1')).text).toBe(
      'POST www.youtube.com/youtubei/v1/search alt=json&prettyPrint=false {"client":"WEB","query":"lofi","safety":false}',
    );
  });

  it('keeps what changes the answer: Restricted Mode and the client that asks', () => {
    const ids = [session('a'), session('a', true), session('a', false, 'ANDROID')].map((b) => search(b).id);
    expect(new Set(ids).size).toBe(3);
  });

  it('drops googlevideo per-request params and the query order, keeps the rest and the Range', () => {
    const a = requestKey({ method: 'GET', url: 'https://r.googlevideo.com/v?itag=18&rn=1&rbuf=0&cpn=x' });
    const b = requestKey({ method: 'GET', url: 'https://r.googlevideo.com/v?cpn=y&rn=7&itag=18' });
    expect(a).toEqual(b);
    expect(a).toMatchObject({ host: 'r.googlevideo.com', text: 'GET r.googlevideo.com/v itag=18' });
    expect(a.id).toMatch(/^[0-9a-f]{24}$/);
    const ranged = requestKey({
      method: 'GET',
      url: 'https://r.googlevideo.com/v?itag=18',
      range: 'bytes=0-9',
    });
    expect(ranged.text).toBe('GET r.googlevideo.com/v itag=18 range=bytes=0-9');
  });

  it('keeps a body that is not a JSON object as it is, and sorts nested keys of one that is', () => {
    expect(normalBody('q=1&b=2')).toBe('q=1&b=2');
    expect(normalBody('3')).toBe('3');
    expect(normalBody('{"b":[{"z":1,"a":null}],"a":1}')).toBe(
      '{"a":1,"b":[{"a":null,"z":1}],"safety":false}',
    );
  });
});

describe('UPSTREAM settings', () => {
  it('defaults to live with the committed recordings dir, and refuses an unknown mode', () => {
    expect(upstreamSettings({}, '/srv')).toEqual({ mode: 'live', dir: '/srv/fixtures/upstream' });
    expect(upstreamSettings({ UPSTREAM: 'replay', UPSTREAM_DIR: '/r' }, '/srv')).toEqual({
      mode: 'replay',
      dir: '/r',
    });
    expect(() => upstreamSettings({ UPSTREAM: 'mock' }, '/srv')).toThrow(
      /live, record or replay, not "mock"/,
    );
  });
});
