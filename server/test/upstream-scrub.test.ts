import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { keyOf, requestKey } from '../src/upstream/key.js';
import { FAKE_IP, capturedIps, ipForms, scrubAddresses, scrubIp } from '../src/upstream/scrub.js';
import { scrubRecordings } from '../src/upstream/scrubRecordings.js';
import { load, save } from '../src/upstream/store.js';

// A documentation address (RFC 3849) stands in for the capture host's.
const IP = '2001:db8:303:14::1';
const ENC = encodeURIComponent(IP);
const media = (ip: string) =>
  `https://rr2---sn-x.googlevideo.com/videoplayback/id/7/ip/${ip}/itag/269/seg.ts`;

describe('scrubIp (issue #51)', () => {
  it('replaces every ip parameter form: query, path, encoded colons and a URL inside a URL', () => {
    expect(scrubIp(`a?ip=${ENC}&id=1`)).toBe(`a?ip=${FAKE_IP}&id=1`);
    expect(scrubIp(`a&ip=1.2.3.4&b`)).toBe(`a&ip=${FAKE_IP}&b`);
    expect(scrubIp(media(IP))).toBe(media(FAKE_IP));
    expect(scrubIp(`u=x%26ip%3D${IP}%26ipbits%3D0`)).toBe(`u=x%26ip%3D${FAKE_IP}%26ipbits%3D0`);
  });

  it('leaves look-alikes alone: sparams lists, ipbits, other parameters', () => {
    const text = 'sparams=ip%2Cid%2Citag&ipbits=0&skip=1&vip=2001';
    expect(scrubIp(text)).toBe(text);
  });
});

describe('the capture host address, in every form it is written', () => {
  it('learns it from the ip parameters, never the fake one or 0.0.0.0', () => {
    expect(capturedIps(`?ip=${ENC}&a&ip=0.0.0.0&b/ip/${FAKE_IP}/&ip=${ENC}`)).toEqual([IP]);
  });

  it('writes an IPv6 compressed, expanded, zero-padded and percent-encoded', () => {
    const forms = ipForms(IP);
    expect(forms).toEqual(
      expect.arrayContaining([IP, '2001:db8:303:14:0:0:0:1', '2001:0db8:0303:0014:0000:0000:0000:0001', ENC]),
    );
    expect(forms[0]?.length).toBeGreaterThanOrEqual(forms.at(-1)?.length ?? 0);
    expect(ipForms('1.2.3.4')).toEqual(['1.2.3.4']);
  });

  it('replaces it anywhere, e.g. the expanded address sw.js_data carries', () => {
    expect(scrubAddresses(`["es","FR",null,"2001:db8:303:14:0:0:0:1"] ?ip=${ENC}`, [IP])).toBe(
      `["es","FR",null,"${FAKE_IP}"] ?ip=${FAKE_IP}`,
    );
  });
});

describe('the request key ignores which IP the capture came from', () => {
  it('names the same recording for the live URL and the replayed, scrubbed one', () => {
    const live = requestKey({ method: 'GET', url: media(IP) });
    expect(requestKey({ method: 'GET', url: media(FAKE_IP) })).toEqual(live);
    expect(live.text).toContain(`/ip/${FAKE_IP}/`);
  });
});

describe('scrubRecordings', () => {
  const dir = () => mkdtempSync(join(tmpdir(), 'cp-scrub-'));
  const old = (text: string) => keyOf('h.googlevideo.com', text);

  it('rewrites keys and bodies, renames a file whose key changed, and is idempotent', () => {
    const d = dir();
    const before = old(`GET h.googlevideo.com/videoplayback/ip/${IP}/itag/1`);
    save(d, before, { key: before.text, status: 200, headers: {}, text: `#EXTM3U\n${media(IP)}` });
    const sw = keyOf('www.youtube.com', 'GET www.youtube.com/sw.js_data');
    save(d, sw, { key: sw.text, status: 200, headers: {}, text: '["2001:db8:303:14:0:0:0:1"]' });
    const bytes = keyOf('h.googlevideo.com', 'GET h.googlevideo.com/seg');
    save(d, bytes, { key: bytes.text, status: 200, headers: {}, base64: 'AAE=' });

    expect(scrubRecordings(d)).toBe(2);
    const after = old(`GET h.googlevideo.com/videoplayback/ip/${FAKE_IP}/itag/1`);
    expect(load(d, before)).toBeUndefined();
    expect(load(d, after)).toEqual({
      key: after.text,
      status: 200,
      headers: {},
      text: `#EXTM3U\n${media(FAKE_IP)}`,
    });
    expect(load(d, sw)?.text).toBe(`["${FAKE_IP}"]`);
    expect(load(d, bytes)?.base64).toBe('AAE=');
    expect(readdirSync(join(d, 'recordings', 'h.googlevideo.com'))).toHaveLength(2);
    expect(scrubRecordings(d)).toBe(0);
  });
});
