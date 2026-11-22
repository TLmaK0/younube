import type { FastifyInstance } from 'fastify';
import { morePlaylist, playlist } from '../playlist.js';

export function playlistRoutes(app: FastifyInstance): void {
  app.get<{ Params: { id: string } }>('/api/playlist/:id', async (req) => playlist(req.params.id));
  app.get<{ Querystring: { cont?: string } }>('/api/playlist-more', async (req) =>
    morePlaylist(String(req.query.cont)),
  );
}
