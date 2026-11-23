import { readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { keyOf, type RequestKey } from './key.js';
import { capturedIps, scrubAddresses } from './scrub.js';
import { load, save, type Recording } from './store.js';

// The last step of a capture (scripts/record.sh) and the one-time migration of issue #51: every
// recording's stored key and text body get the fake IP, and a file whose key changed is renamed to
// it. During the capture itself nothing is scrubbed, so the live URLs it follows keep working.
// Media bytes (base64) are left as they are: a segment names no URL.

interface Entry {
  host: string;
  id: string;
}

function entries(dir: string): Entry[] {
  const root = join(dir, 'recordings');
  return readdirSync(root).flatMap((host) =>
    readdirSync(join(root, host)).map((file) => ({ host, id: file.replace(/\.json\.gz$/, '') })),
  );
}

const keyFor = (e: Entry): RequestKey => ({ id: e.id, host: e.host, text: '' });

function scrubbed(r: Recording, ips: string[]): Recording {
  const clean = (t: string) => scrubAddresses(t, ips);
  return { ...r, key: clean(r.key), ...(r.text === undefined ? {} : { text: clean(r.text) }) };
}

function rewrite(dir: string, e: Entry, ips: string[]): boolean {
  const before = load(dir, keyFor(e));
  if (!before) return false;
  const after = scrubbed(before, ips);
  const key = keyOf(e.host, after.key);
  if (JSON.stringify(after) === JSON.stringify(before) && key.id === e.id) return false;
  save(dir, key, after);
  if (key.id !== e.id) rmSync(join(dir, 'recordings', e.host, `${e.id}.json.gz`));
  return true;
}

// First pass: which address the capture was made from, as its `ip` parameters name it. That same
// address is then replaced wherever and however it is written, not only inside an `ip` parameter.
function ipsOf(dir: string, all: Entry[]): string[] {
  const texts = all.map((e) => load(dir, keyFor(e))).map((r) => `${r?.key ?? ''}\n${r?.text ?? ''}`);
  return [...new Set(texts.flatMap(capturedIps))];
}

/** Scrubs every recording under `<dir>/recordings`; answers how many files it rewrote. */
export function scrubRecordings(dir: string): number {
  const all = entries(dir);
  const ips = ipsOf(dir, all);
  return all.filter((e) => rewrite(dir, e, ips)).length;
}
