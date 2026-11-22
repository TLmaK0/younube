import type { FastifyInstance } from 'fastify';
import { isRestricted, more, parseKind, search, suggest } from '../search.js';

interface Query {
  q?: string;
  type?: string;
  cont?: string;
  restricted?: string;
}

export function searchRoutes(app: FastifyInstance): void {
  app.get<{ Querystring: Query }>('/api/search', async (req) =>
    req.query.cont
      ? more(req.query.cont)
      : search(req.query.q ?? '', parseKind(req.query.type), isRestricted(req.query.restricted)),
  );
  app.get<{ Querystring: Query }>('/api/suggest', async (req) => suggest(req.query.q ?? ''));
}
