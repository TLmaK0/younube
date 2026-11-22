import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { Card, PlaylistDetails, VideoCard } from '../../../server/src/types';
import { useT } from '../app/context';
import { useAsync } from '../app/useAsync';
import { usePaged } from '../app/usePaged';
import { Failure } from '../components/Failure';
import { Icon } from '../components/Icon';
import { PagedList } from '../components/PagedList';
import { VideoRow } from '../components/SearchRows';
import { playlistMore, playlistOf } from '../lib/endpoints';

function PlayAll({ p }: { p: PlaylistDetails }) {
  const t = useT();
  const first = p.items.find((c): c is VideoCard => c.kind === 'video');
  if (!first) return null;
  return (
    <Link className="pill primary" to={`/watch?v=${first.id}&list=${p.id}`} data-testid="play-all">
      <Icon name="play" /> {t('library.playAll')}
    </Link>
  );
}

function Header({ p }: { p: PlaylistDetails }) {
  return (
    <header className="playlist-header">
      {p.thumbnail && <img src={p.thumbnail} alt="" referrerPolicy="no-referrer" />}
      <h1 data-testid="playlist-title">{p.title}</h1>
      {p.owner && (
        <Link to={`/channel/${p.owner.id}`} className="owner-name">
          {p.owner.name}
        </Link>
      )}
      <p className="meta">{[p.count, p.views, p.updated].filter(Boolean).join(' · ')}</p>
      <PlayAll p={p} />
    </header>
  );
}

function Items({ p }: { p: PlaylistDetails }) {
  const t = useT();
  const first = useCallback(async () => ({ items: p.items, continuation: p.continuation }), [p]);
  const paged = usePaged<Card>(first, playlistMore, p.id);
  const videos = paged.items.filter((c): c is VideoCard => c.kind === 'video');
  return (
    <div className="playlist-items">
      <PagedList paged={paged} empty={t('library.emptyList')}>
        {videos.map((v, i) => (
          <VideoRow key={`${v.id}-${i}`} video={v} extra={`&list=${p.id}`} />
        ))}
      </PagedList>
    </div>
  );
}

export function YoutubePlaylist({ id }: { id: string }) {
  const p = useAsync(() => playlistOf(id), id);
  if (p.state === 'failed') return <Failure reason={p.reason} retry={p.retry} />;
  if (p.state === 'loading') return <div className="spinner" />;
  return (
    <div className="playlist-page">
      <Header p={p.data} />
      <Items p={p.data} />
    </div>
  );
}
