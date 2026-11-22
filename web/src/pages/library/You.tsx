import { Link } from 'react-router-dom';
import type { VideoCard } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { Grid } from '../../components/Grid';
import type { TextKey } from '../../lib/i18n';

function Shelf({ title, to, videos }: { title: TextKey; to: string; videos: VideoCard[] }) {
  const t = useT();
  if (!videos.length) return null;
  return (
    <section className="channel-shelf">
      <div className="feed-head">
        <h2 className="shelf-title">{t(title)}</h2>
        <Link to={to} className="pill">
          {t('library.viewAll')}
        </Link>
      </div>
      <Grid cards={videos.slice(0, 8)} />
    </section>
  );
}

const empty = { history: [], watchLater: [], liked: [] };

export function You() {
  const t = useT();
  const lib = useLibrary().library ?? empty;
  return (
    <div className="feed">
      <h1 className="feed-title">{t('nav.you')}</h1>
      <Shelf title="library.history" to="/feed/history" videos={lib.history} />
      <Shelf title="nav.watchLater" to="/playlist?list=WL" videos={lib.watchLater} />
      <Shelf title="nav.liked" to="/playlist?list=LL" videos={lib.liked} />
    </div>
  );
}
