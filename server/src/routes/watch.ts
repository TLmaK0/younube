import type { FastifyInstance } from 'fastify';
import { comments, moreRelated, video } from '../watch.js';

export function watchRoutes(app: FastifyInstance): void {
  app.get<{ Params: { id: string } }>('/api/video/:id', async (req) => video(req.params.id));
  app.get<{ Params: { id: string }; Querystring: { cont?: string } }>('/api/comments/:id', async (req) =>
    comments(req.params.id, req.query.cont),
  );
  app.get<{ Querystring: { cont?: string } }>('/api/related', async (req) =>
    moreRelated(String(req.query.cont)),
  );
}
