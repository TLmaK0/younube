import type { FastifyInstance } from 'fastify';
import { MediaService } from '../media/service.js';
import { makeProxy } from '../media/proxy.js';
import { publicStreams } from '../media/streams.js';

type CaptionsReq = { Params: { id: string }; Querystring: { lang?: string; tlang?: string } };

export function mediaRoutes(app: FastifyInstance, media: MediaService, fetcher: typeof fetch = fetch): void {
  app.get<{ Params: { id: string } }>('/api/streams/:id', async (req) =>
    publicStreams(await media.streams(req.params.id)),
  );
  app.get<CaptionsReq>('/api/captions/:id', async (req, reply) =>
    reply
      .type('text/vtt; charset=utf-8')
      .send(await media.captions(req.params.id, String(req.query.lang), req.query.tlang)),
  );
  app.get<{ Params: { id: string } }>('/api/hls/:id', async (req, reply) =>
    reply
      .type('application/vnd.apple.mpegurl')
      .header('cache-control', 'no-store')
      .send(await media.master(req.params.id)),
  );
  app.get<{ Querystring: { u?: string } }>('/api/proxy', makeProxy(fetcher));
}
