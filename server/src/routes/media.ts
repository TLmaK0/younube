import type { FastifyInstance } from 'fastify';
import { MediaService } from '../media/service.js';
import { makeProxy } from '../media/proxy.js';

export function mediaRoutes(app: FastifyInstance, media: MediaService, fetcher: typeof fetch = fetch): void {
  app.get<{ Params: { id: string } }>('/api/streams/:id', async (req) => {
    const { master: _hidden, ...streams } = await media.streams(req.params.id);
    void _hidden;
    return streams;
  });
  app.get<{ Params: { id: string } }>('/api/hls/:id', async (req, reply) =>
    reply
      .type('application/vnd.apple.mpegurl')
      .header('cache-control', 'no-store')
      .send(await media.master(req.params.id)),
  );
  app.get<{ Querystring: { u?: string } }>('/api/proxy', makeProxy(fetcher));
}
