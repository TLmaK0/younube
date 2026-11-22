import type { FastifyInstance } from 'fastify';
import { home, parseChip } from '../home.js';
import { isRestricted } from '../search.js';
import { shortsFeed } from '../shorts.js';

export function homeRoutes(app: FastifyInstance): void {
  app.get<{ Querystring: { chip?: string; restricted?: string } }>('/api/home', async (req) =>
    home(parseChip(req.query.chip), isRestricted(req.query.restricted)),
  );
  app.get('/api/shorts', async () => shortsFeed());
}
