import type { FastifyInstance } from 'fastify';
import { isRestricted, more, search, suggest } from '../search.js';
import { parseFilters, type FilterQuery } from '../searchFilters.js';

interface Query extends FilterQuery {
  q?: string;
  cont?: string;
  restricted?: string;
}

export function searchRoutes(app: FastifyInstance): void {
  app.get<{ Querystring: Query }>('/api/search', async (req) =>
    req.query.cont
      ? more(req.query.cont)
      : search(req.query.q ?? '', parseFilters(req.query), isRestricted(req.query.restricted)),
  );
  app.get<{ Querystring: Query }>('/api/suggest', async (req) => suggest(req.query.q ?? ''));
}
