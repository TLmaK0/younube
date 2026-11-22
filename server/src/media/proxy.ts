import type { FastifyReply, FastifyRequest } from 'fastify';
import { Readable } from 'node:stream';
import { badRequest } from '../errors.js';
import { allowedUrl } from './allow.js';
import { isPlaylist, rewritePlaylist } from './hls.js';
import { PlaylistCache } from './playlistCache.js';

const passHeaders = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control'];

function forwardHeaders(req: FastifyRequest): Record<string, string> {
  const range = req.headers.range;
  return range ? { range } : {};
}

function streamBody(res: Response, reply: FastifyReply) {
  for (const h of passHeaders) if (res.headers.has(h)) reply.header(h, res.headers.get(h));
  return reply.send(res.body ? Readable.fromWeb(res.body as never) : '');
}

type Req = FastifyRequest<{ Querystring: { u?: string } }>;

const sendPlaylist = (reply: FastifyReply, text: string) =>
  reply.type('application/vnd.apple.mpegurl').send(text);

// Streams one allowed upstream resource to the browser, Range requests included; playlists are
// rewritten on the way so their segments come back through here too.
export const makeProxy =
  (fetcher: typeof fetch, cache = new PlaylistCache()) =>
  async (req: Req, reply: FastifyReply) => {
    const url = allowedUrl(String(req.query.u));
    if (!url) throw badRequest();
    const hit = cache.get(url.href);
    if (hit) return sendPlaylist(reply, hit);
    const res = await fetcher(url, { headers: forwardHeaders(req) });
    reply.code(res.status);
    if (!isPlaylist(url.pathname, res.headers.get('content-type'))) return streamBody(res, reply);
    const text = rewritePlaylist(await res.text(), url.toString());
    if (res.ok) cache.put(url.href, text);
    return sendPlaylist(reply, text);
  };
