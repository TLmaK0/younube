// Counts where an IP address is written in the tree (issue #51): plain files, every gzip recording
// decompressed and its base64 media decoded. The IP is an argument, so this file never holds it.
// Usage: node scripts/find-ip.mjs <ip> [dir...]   (exit 1 when found, 2 when nothing was read)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

const [ip, ...roots] = process.argv.slice(2);
if (!ip) throw new Error('usage: node scripts/find-ip.mjs <ip> [dir...]');
const forms = [ip, encodeURIComponent(ip), encodeURIComponent(ip).toLowerCase()];
const skip = new Set(['node_modules', '.git', 'dist', 'test-results', '.venv']);

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (skip.has(name)) continue;
    if (statSync(path).isDirectory()) yield* files(path);
    else yield path;
  }
}

function texts(path) {
  const raw = readFileSync(path);
  if (!path.endsWith('.gz')) return [raw.toString('latin1')];
  const rec = gunzipSync(raw).toString('utf8');
  const media = /"base64":\s*"([^"]*)"/.exec(rec)?.[1];
  return [rec, media ? Buffer.from(media, 'base64').toString('latin1') : ''];
}

let read = 0;
let hits = 0;
for (const root of roots.length ? roots : ['.'])
  for (const path of files(root)) {
    read += 1;
    const n = texts(path).reduce((sum, t) => sum + forms.reduce((s, f) => s + t.split(f).length - 1, 0), 0);
    if (n) console.log(`${n}\t${path}`);
    hits += n;
  }
console.log(`${hits} occurrences in ${read} files read`);
process.exit(read === 0 ? 2 : hits ? 1 : 0);
