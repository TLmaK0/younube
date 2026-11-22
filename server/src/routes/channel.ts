import type { FastifyInstance } from 'fastify';
import { channel, moreChannel, parseSort, parseTab } from '../channel.js';
import { channelPosts, channelSearch, morePosts } from '../channelFeeds.js';

type Query = { tab?: string; sort?: string; cont?: string; q?: string };

export function channelRoutes(app: FastifyInstance): void {
  app.get<{ Params: { ref: string }; Querystring: Query }>('/api/channel/:ref', async (req) =>
    channel(req.params.ref, parseTab(req.query.tab), parseSort(req.query.sort)),
  );
  app.get<{ Querystring: Query }>('/api/channel-more', async (req) => moreChannel(String(req.query.cont)));
  app.get<{ Params: { ref: string } }>('/api/channel-posts/:ref', async (req) =>
    channelPosts(req.params.ref),
  );
  app.get<{ Querystring: Query }>('/api/channel-posts-more', async (req) =>
    morePosts(String(req.query.cont)),
  );
  app.get<{ Params: { ref: string }; Querystring: Query }>('/api/channel-search/:ref', async (req) =>
    channelSearch(req.params.ref, String(req.query.q ?? '')),
  );
}
