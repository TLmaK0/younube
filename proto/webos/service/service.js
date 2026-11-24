// YouNube's JS service on webOS (issue #73): the app is a page with no origin and YouTube's API does
// not allow cross-origin calls, so src/net.web.ts sends youtubei.js's requests here. Node's https has
// no CORS. Old Node (webOS 6 has 12): no fetch, so https.request.
const Service = require('webos-service');
const https = require('https');
const { URL } = require('url');

const service = new Service('com.younube.proto.service');
const SKIP = new Set(['host', 'origin', 'referer', 'content-length', 'connection', 'accept-encoding']);

service.register('fetch', msg => {
  const p = msg.payload;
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
  const req = https.request({ method: p.method || 'GET', hostname: u.hostname, path: u.pathname + u.search, headers }, res => {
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
});
