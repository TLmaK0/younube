import { useSearchParams } from 'react-router-dom';
import { useT } from '../app/context';
import { isLocal } from '../lib/localLists';
import { LocalListPage } from './library/LocalListPage';

// /playlist?list=… — our own lists (WL, LL, local UUIDs) live here; YouTube playlists come in #10.
export function PlaylistRoute() {
  const t = useT();
  const id = useSearchParams()[0].get('list') ?? '';
  return isLocal(id) ? <LocalListPage id={id} /> : <p className="empty">{t('page.notFound')}</p>;
}
