// Serves dist-web for a desktop browser, with /proxy doing what the webOS JS service does on the TV
// (YouTube's API refuses cross-origin calls). Usage: node scripts/web-serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = new URL('../dist-web/', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const port = Number(process.argv[2] || 8787);

createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/proxy') {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    let w;
    try {
      w = JSON.parse(Buffer.concat(chunks).toString());
      new URL(w.url);
    } catch {
      return res.writeHead(400).end('bad request');
    }
    const headers = { ...w.headers };
    for (const h of ['host', 'origin', 'referer', 'content-length', 'connection', 'accept-encoding']) delete headers[h];
    try {
      const r = await fetch(w.url, { method: w.method, headers, body: w.body ? Buffer.from(w.body, 'base64') : undefined });
      const out = { status: r.status, headers: {}, body: Buffer.from(await r.arrayBuffer()).toString('base64') };
      r.headers.forEach((v, k) => { if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(k)) out.headers[k] = v; });
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(out));
    } catch (e) {
      console.error('proxy', w.method, w.url.slice(0, 120), e);
      if (!res.headersSent) res.writeHead(502).end(String(e));
    }
    return;
  }
  let path;
  try {
    path = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  } catch {
    return res.writeHead(400).end();
  }
  if (!path.startsWith(root)) return res.writeHead(403).end();
  try {
    const file = path.endsWith('/') ? join(path, 'index.html') : path;
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }).end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/`)); // this machine only: /proxy fetches any URL
