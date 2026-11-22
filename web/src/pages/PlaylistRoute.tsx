import { useSearchParams } from 'react-router-dom';
import { isLocal } from '../lib/localLists';
import { LocalListPage } from './library/LocalListPage';
import { YoutubePlaylist } from './YoutubePlaylist';

// /playlist?list=… — our own lists (WL, LL, local UUIDs) or a YouTube playlist.
export function PlaylistRoute() {
  const id = useSearchParams()[0].get('list') ?? '';
  return isLocal(id) ? <LocalListPage id={id} /> : <YoutubePlaylist id={id} />;
}
