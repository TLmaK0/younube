// YouNube's JS service on webOS (issue #73): the app is a page with no origin and YouTube's API does
// not allow cross-origin calls, so src/net.web.ts sends youtubei.js's requests here. Node's https has
// no CORS. Old Node (webOS 6 has 12): no fetch, so https.request.
const Service = require('webos-service');
const https = require('https');
const http = require('http');
const { URL } = require('url');

const service = new Service('com.younube.proto.service');
const SKIP = new Set(['host', 'origin', 'referer', 'content-length', 'connection', 'accept-encoding']);

service.register('fetch', msg => get(msg, msg.payload, 0));

function get(msg, p, hops) {
  let u;
  try {
    u = new URL(p.url);
  } catch (e) {
    return msg.respond({ returnValue: false, errorText: 'bad url' });
  }
  const headers = {};
  Object.keys(p.headers || {}).forEach(k => { if (!SKIP.has(k.toLowerCase())) headers[k] = p.headers[k]; });
  const body = p.body ? Buffer.from(p.body, 'base64') : null;
  if (body) headers['content-length'] = body.length;
  const lib = u.protocol === 'http:' ? http : https;
  const req = lib.request({ method: p.method || 'GET', hostname: u.hostname, port: u.port || undefined, path: u.pathname + u.search, headers }, res => {
    // Redirects are followed, as fetch does (a GET after 301/302/303).
    if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && hops < 5) {
      res.resume();
      const next = new URL(res.headers.location, u).toString();
      const keep = res.statusCode === 307 || res.statusCode === 308;
      return get(msg, { ...p, url: next, method: keep ? p.method : 'GET', body: keep ? p.body : undefined }, hops + 1);
    }
    const chunks = [];
    res.on('data', c => chunks.push(c));
    res.on('end', () => {
      const out = {};
      Object.keys(res.headers).forEach(k => { if (!['content-encoding', 'content-length', 'transfer-encoding'].includes(k)) out[k] = String(res.headers[k]); });
      msg.respond({ returnValue: true, status: res.statusCode, headers: out, body: Buffer.concat(chunks).toString('base64') });
    });
  });
  req.on('error', e => msg.respond({ returnValue: false, errorText: String(e.message || e) }));
  if (body) req.write(body);
  req.end();
}
