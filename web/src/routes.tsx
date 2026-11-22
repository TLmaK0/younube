import type { ReactElement } from 'react';
import { useT } from './app/context';
import { Channel } from './pages/Channel';
import { Hashtag } from './pages/Hashtag';
import { Home } from './pages/Home';
import { Channels } from './pages/library/Channels';
import { History } from './pages/library/History';
import { Playlists } from './pages/library/Playlists';
import { Subscriptions } from './pages/library/Subscriptions';
import { You } from './pages/library/You';
import { PlaylistRoute } from './pages/PlaylistRoute';
import { Results } from './pages/Results';
import { Shorts } from './pages/Shorts';
import { Watch } from './pages/Watch';

function NotFound() {
  const t = useT();
  return <p className="empty">{t('page.notFound')}</p>;
}

// Every route of the app, in YouTube's own URL shapes.
export const routes: [string, ReactElement][] = [
  ['/', <Home />],
  ['/results', <Results />],
  ['/watch', <Watch />],
  ['/shorts', <Shorts />],
  ['/shorts/:id', <Shorts />],
  ['/channel/:id', <Channel />],
  ['/c/:handle', <Channel />],
  ['/feed/subscriptions', <Subscriptions />],
  ['/feed/history', <History />],
  ['/feed/you', <You />],
  ['/feed/channels', <Channels />],
  ['/feed/playlists', <Playlists />],
  ['/playlist', <PlaylistRoute />],
  ['/hashtag/:tag', <Hashtag />],
  ['*', <NotFound />],
];
