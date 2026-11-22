import type { FastifyInstance } from 'fastify';
import { hashtag, moreHashtag } from '../hashtag.js';
import { isRestricted } from '../search.js';

export function hashtagRoutes(app: FastifyInstance): void {
  app.get<{ Params: { tag: string }; Querystring: { restricted?: string } }>(
    '/api/hashtag/:tag',
    async (req) => hashtag(req.params.tag, isRestricted(req.query.restricted)),
  );
  app.get<{ Querystring: { cont?: string } }>('/api/hashtag-more', async (req) =>
    moreHashtag(String(req.query.cont)),
  );
}
