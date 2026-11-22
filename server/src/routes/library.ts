import type { FastifyInstance } from 'fastify';
import * as change from '../library/changes.js';
import { subscriptionFeed } from '../library/feed.js';
import type { LibraryStore } from '../library/store.js';
import { channelRef, title, videoCard } from '../library/validate.js';

type Id = { Params: { id: string } };
type Two = { Params: { id: string; video: string } };

const lists: Record<string, change.ListName> = { 'watch-later': 'watchLater', liked: 'liked' };

function listRoutes(app: FastifyInstance, store: LibraryStore): void {
  app.post<{ Params: { list: string } }>('/api/library/:list', async (req, reply) => {
    const list = lists[req.params.list];
    return list
      ? store.update(change.addTo(list, videoCard(req.body)))
      : reply.code(404).send({ error: 'not_found' });
  });
  app.delete<{ Params: { list: string; id: string } }>('/api/library/:list/:id', async (req, reply) => {
    const list = lists[req.params.list];
    return list
      ? store.update(change.removeFrom(list, req.params.id))
      : reply.code(404).send({ error: 'not_found' });
  });
}

function playlistRoutes(app: FastifyInstance, store: LibraryStore): void {
  app.post('/api/playlists', async (req) => store.update(change.createPlaylist(title(req.body))));
  app.delete<Id>('/api/playlists/:id', async (req) => store.update(change.deletePlaylist(req.params.id)));
  app.post<Id>('/api/playlists/:id/videos', async (req) =>
    store.update(change.addToPlaylist(req.params.id, videoCard(req.body))),
  );
  app.delete<Two>('/api/playlists/:id/videos/:video', async (req) =>
    store.update(change.removeFromPlaylist(req.params.id, req.params.video)),
  );
}

export function libraryRoutes(app: FastifyInstance, store: LibraryStore): void {
  app.get('/api/library', async () => store.read());
  app.post('/api/subscriptions', async (req) => store.update(change.subscribe(channelRef(req.body))));
  app.delete<Id>('/api/subscriptions/:id', async (req) => store.update(change.unsubscribe(req.params.id)));
  app.post('/api/history', async (req) => store.update(change.watched(videoCard(req.body), Date.now())));
  app.delete<Id>('/api/history/:id', async (req) => store.update(change.forget(req.params.id)));
  app.delete('/api/history', async () => store.update(change.clearHistory()));
  app.get('/api/feed/subscriptions', async () => subscriptionFeed((await store.read()).subscriptions));
  listRoutes(app, store);
  playlistRoutes(app, store);
}
