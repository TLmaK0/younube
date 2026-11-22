import type { ChannelRef, Library, VideoCard, VideoDetails } from '../../../server/src/types';
import { request } from './api';

const send = (method: string, url: string, body?: unknown) =>
  request<Library>(url, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

// Every write answers with the whole library, so the UI never drifts from the file on disk.
export const libraryApi = {
  read: () => request<Library>('/api/library'),
  subscribe: (c: ChannelRef) => send('POST', '/api/subscriptions', c),
  unsubscribe: (id: string) => send('DELETE', `/api/subscriptions/${id}`),
  watched: (v: VideoCard) => send('POST', '/api/history', v),
  forget: (id: string) => send('DELETE', `/api/history/${id}`),
  clearHistory: () => send('DELETE', '/api/history'),
  add: (list: 'watch-later' | 'liked', v: VideoCard) => send('POST', `/api/library/${list}`, v),
  remove: (list: 'watch-later' | 'liked', id: string) => send('DELETE', `/api/library/${list}/${id}`),
  createPlaylist: (title: string) => send('POST', '/api/playlists', { title }),
  deletePlaylist: (id: string) => send('DELETE', `/api/playlists/${id}`),
  addToPlaylist: (id: string, v: VideoCard) => send('POST', `/api/playlists/${id}/videos`, v),
  removeFromPlaylist: (id: string, video: string) => send('DELETE', `/api/playlists/${id}/videos/${video}`),
};

// The card a watch page stores in history, likes or lists.
export function cardOf(d: VideoDetails): VideoCard {
  const { id, title, views, relative, live, channel } = d;
  return {
    kind: 'video',
    id,
    title,
    thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    views,
    published: relative,
    live,
    channel: { id: channel.id, name: channel.name, avatar: channel.avatar, verified: channel.verified },
  };
}

export const has = (list: { id: string }[] | undefined, id: string): boolean =>
  !!list?.some((x) => x.id === id);
