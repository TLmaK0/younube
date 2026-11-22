import type { VideoCard } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { useAsync, type Async } from '../../app/useAsync';
import { Failure } from '../../components/Failure';
import { Grid } from '../../components/Grid';
import { subscriptionFeed } from '../../lib/endpoints';

function Feed({ feed }: { feed: Async<VideoCard[]> }) {
  const t = useT();
  if (feed.state === 'failed') return <Failure reason={feed.reason} retry={feed.retry} />;
  if (feed.state === 'loading') return <div className="spinner" />;
  return (
    <div className="feed">
      <h1 className="feed-title">{t('nav.subscriptions')}</h1>
      <Grid cards={feed.data} />
    </div>
  );
}

export function Subscriptions() {
  const t = useT();
  const subs = useLibrary().library?.subscriptions ?? [];
  const feed = useAsync(subscriptionFeed, subs.map((s) => s.id).join(','));
  return subs.length ? <Feed feed={feed} /> : <p className="empty">{t('library.emptyFeed')}</p>;
}
