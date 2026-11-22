import Fastify, { type FastifyInstance } from 'fastify';
import { existsSync } from 'node:fs';
import fastifyStatic from '@fastify/static';
import type { Config } from './config.js';

export async function buildApp(config: Config): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  app.get('/api/health', async () => ({ ok: true }));
  await serveWeb(app, config.webDist);
  return app;
}

// The built SPA is served by the API so production is one process on one port. Any non-API route
// falls back to index.html so client-side routes (/watch, /results…) survive a reload.
async function serveWeb(app: FastifyInstance, webDist: string): Promise<void> {
  if (!existsSync(webDist)) return;
  await app.register(fastifyStatic, { root: webDist });
  app.setNotFoundHandler((req, reply) => {
    if (req.url.startsWith('/api/')) return reply.code(404).send({ error: 'not_found' });
    return reply.sendFile('index.html');
  });
}
