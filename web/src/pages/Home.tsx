import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Card } from '../../../server/src/types';
import { useApp, useT } from '../app/context';
import { useLibrary } from '../app/library';
import { useAsync } from '../app/useAsync';
import { usePaged } from '../app/usePaged';
import { Chips } from '../components/Chips';
import { Grid } from '../components/Grid';
import { PagedList } from '../components/PagedList';
import { homeOf, searchMore, subscriptionFeed, type HomeChip } from '../lib/endpoints';
import type { TextKey } from '../lib/i18n';

const chips: [HomeChip, TextKey][] = [
  ['all', 'search.all'],
  ['music', 'nav.music'],
  ['gaming', 'nav.gaming'],
  ['news', 'nav.news'],
  ['sports', 'nav.sports'],
  ['live', 'nav.live'],
  ['learning', 'nav.learning'],
];

// On "Todo", the newest uploads of the local subscriptions come first, as on YouTube's home.
function useSubscriptionVideos() {
  const subs = useLibrary().library?.subscriptions ?? [];
  const feed = useAsync(subscriptionFeed, subs.map((s) => s.id).join(','));
  return subs.length && feed.state === 'ready' ? feed.data : [];
}

function SubscriptionShelf() {
  const t = useT();
  const videos = useSubscriptionVideos();
  if (!videos.length) return null;
  return (
    <section className="home-shelf" data-testid="home-subscriptions">
      <h2 className="shelf-title">{t('home.fromSubscriptions')}</h2>
      <Grid cards={videos.slice(0, 8)} />
    </section>
  );
}

function Feed({ chip }: { chip: HomeChip }) {
  const t = useT();
  const { restricted } = useApp();
  const first = useCallback(() => homeOf(chip, restricted), [chip, restricted]);
  const paged = usePaged<Card>(first, searchMore, `${chip}|${restricted}`);
  const videos = paged.items.filter((c) => c.kind === 'video' && (chip === 'live' || c.duration));
  return (
    <PagedList paged={paged} empty={t('search.empty')}>
      <Grid cards={videos} />
    </PagedList>
  );
}

export function Home() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const chip = (params.get('chip') ?? 'all') as HomeChip;
  return (
    <div className="home" data-testid="home">
      <div className="home-chips">
        <Chips
          chips={chips.map(([key, label]) => ({ key, label: t(label) }))}
          active={chip}
          onPick={(c) => setParams(c === 'all' ? {} : { chip: c })}
        />
      </div>
      {chip === 'all' && <SubscriptionShelf />}
      <Feed key={chip} chip={chip} />
    </div>
  );
}
