import type { FastifyInstance } from 'fastify';
import { home, parseChip } from '../home.js';

export function homeRoutes(app: FastifyInstance): void {
  app.get<{ Querystring: { chip?: string } }>('/api/home', async (req) => home(parseChip(req.query.chip)));
}
