import type { FastifyInstance } from 'fastify';
import { channel, moreChannel, parseTab } from '../channel.js';

export function channelRoutes(app: FastifyInstance): void {
  app.get<{ Params: { ref: string }; Querystring: { tab?: string } }>('/api/channel/:ref', async (req) =>
    channel(req.params.ref, parseTab(req.query.tab)),
  );
  app.get<{ Querystring: { cont?: string } }>('/api/channel-more', async (req) =>
    moreChannel(String(req.query.cont)),
  );
}
