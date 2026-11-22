import { Link } from 'react-router-dom';
import type { VideoCard } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { Icon } from '../../components/Icon';
import { VideoRow } from '../../components/SearchRows';
import { localList, type LocalList } from '../../lib/localLists';

function useRemove(list: LocalList): (v: VideoCard) => void {
  const { act } = useLibrary();
  if (list.kind === 'playlist') return (v) => act.removeFromPlaylist(list.id, v.id);
  return (v) => act.remove(list.kind === 'liked' ? 'liked' : 'watch-later', v.id);
}

function Item({ video, list }: { video: VideoCard; list: LocalList }) {
  const t = useT();
  const remove = useRemove(list);
  return (
    <div className="list-item">
      <VideoRow video={video} extra={`&list=${list.id}`} />
      <button className="icon-btn" aria-label={t('library.remove')} onClick={() => remove(video)}>
        <Icon name="remove" />
      </button>
    </div>
  );
}

function Header({ list }: { list: LocalList }) {
  const t = useT();
  const first = list.videos[0];
  return (
    <header className="playlist-header">
      {first && <img src={first.thumbnail} alt="" referrerPolicy="no-referrer" />}
      <h1 data-testid="playlist-title">{list.titleKey ? t(list.titleKey) : list.title}</h1>
      <p className="meta">
        {[t('library.private'), t('library.videos', { n: list.videos.length })].join(' · ')}
      </p>
      {first && (
        <Link className="pill primary" to={`/watch?v=${first.id}&list=${list.id}`} data-testid="play-all">
          <Icon name="play" /> {t('library.playAll')}
        </Link>
      )}
    </header>
  );
}

export function LocalListPage({ id }: { id: string }) {
  const t = useT();
  const list = localList(useLibrary().library, id);
  if (!list) return <div className="spinner" />;
  return (
    <div className="playlist-page">
      <Header list={list} />
      <div className="playlist-items">
        {list.videos.length === 0 && <p className="empty">{t('library.emptyList')}</p>}
        {list.videos.map((v) => (
          <Item key={v.id} video={v} list={list} />
        ))}
      </div>
    </div>
  );
}
