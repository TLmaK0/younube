import type { FastifyInstance } from 'fastify';
import { comments, replies } from '../comments.js';
import { moreRelated, video } from '../watch.js';

export function watchRoutes(app: FastifyInstance): void {
  app.get<{ Params: { id: string } }>('/api/video/:id', async (req) => video(req.params.id));
  app.get<{ Params: { id: string }; Querystring: { cont?: string; sort?: string } }>(
    '/api/comments/:id',
    async (req) => comments(req.params.id, req.query.cont, req.query.sort),
  );
  app.get<{ Querystring: { cont?: string } }>('/api/replies', async (req) => replies(String(req.query.cont)));
  app.get<{ Querystring: { cont?: string } }>('/api/related', async (req) =>
    moreRelated(String(req.query.cont)),
  );
}
