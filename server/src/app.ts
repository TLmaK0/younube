import Fastify, { type FastifyInstance } from 'fastify';
import { existsSync } from 'node:fs';
import fastifyStatic from '@fastify/static';
import type { Config } from './config.js';
import { toApiError } from './errors.js';
import { MediaService } from './media/service.js';
import { mediaRoutes } from './routes/media.js';
import { LibraryStore } from './library/store.js';
import { channelRoutes } from './routes/channel.js';
import { hashtagRoutes } from './routes/hashtag.js';
import { homeRoutes } from './routes/home.js';
import { libraryRoutes } from './routes/library.js';
import { playlistRoutes } from './routes/playlist.js';
import { searchRoutes } from './routes/search.js';
import { tvApkRoutes } from './routes/tv-apk.js';
import { watchRoutes } from './routes/watch.js';
import { useUpstream } from './upstream/index.js';

// Everything read from YouTube through InnerTube: listings, pages and suggestions.
function youtubeRoutes(app: FastifyInstance): void {
  searchRoutes(app);
  homeRoutes(app);
  watchRoutes(app);
  channelRoutes(app);
  playlistRoutes(app);
  hashtagRoutes(app);
}

// Media (yt-dlp, the HLS master, captions, the proxy) goes out through the upstream seam (#49).
function mediaFromUpstream(app: FastifyInstance, config: Config): void {
  const upstream = useUpstream(config.upstream);
  const media = new MediaService(config.ytDlp, upstream.ytDlp, upstream.fetch, config.ytCookies);
  mediaRoutes(app, media, upstream.fetch);
}

export async function buildApp(config: Config): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  app.setErrorHandler((err, _req, reply) => {
    const api = toApiError(err);
    if (api.reason === 'upstream') console.error(err);
    return reply.code(api.status).send({ error: api.reason });
  });
  app.get('/api/health', async () => ({ ok: true }));
  youtubeRoutes(app);
  libraryRoutes(app, new LibraryStore(config.stateFile));
  mediaFromUpstream(app, config);
  tvApkRoutes(app, config.tvApk);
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
