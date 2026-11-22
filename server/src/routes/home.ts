import type { FastifyInstance } from 'fastify';
import { home, parseChip } from '../home.js';
import { shortsFeed } from '../shorts.js';

export function homeRoutes(app: FastifyInstance): void {
  app.get<{ Querystring: { chip?: string } }>('/api/home', async (req) => home(parseChip(req.query.chip)));
  app.get('/api/shorts', async () => shortsFeed());
}
