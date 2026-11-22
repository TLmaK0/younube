import { useCallback } from 'react';
import type { ChannelCard, ChannelRef, VideoCard } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { subscriptionFeed } from '../../lib/endpoints';
import type { TextKey } from '../../lib/i18n';
import { TvPage } from '../TvPage';
import { AsyncRow, TvRow } from '../TvRow';

const channelCard = (c: ChannelRef): ChannelCard => ({
  kind: 'channel',
  id: c.id,
  name: c.name,
  avatar: c.avatar,
});

interface GridProps {
  id: string;
  title: TextKey;
  videos?: VideoCard[];
  empty: TextKey;
}

/** A page of the local library as one big grid of cards. */
function LibraryGrid({ id, title, videos, empty }: GridProps) {
  const t = useT();
  return (
    <TvPage id={id} ready={!!videos} empty={videos?.length ? undefined : empty}>
      <TvRow id={id} title={t(title)} items={videos ?? []} grid autofocus />
    </TvPage>
  );
}

export function TvHistory() {
  const history = useLibrary().library?.history;
  return <LibraryGrid id="history" title="nav.history" videos={history} empty="library.emptyHistory" />;
}

export function TvWatchLater() {
  const later = useLibrary().library?.watchLater;
  return <LibraryGrid id="watch-later" title="nav.watchLater" videos={later} empty="library.emptyList" />;
}

// The subscribed channels in a row, and their newest videos below.
export function TvSubscriptions() {
  const t = useT();
  const subs = useLibrary().library?.subscriptions;
  const load = useCallback(() => subscriptionFeed(), []);
  return (
    <TvPage id="subscriptions" ready={!!subs} empty={subs?.length ? undefined : 'library.emptyFeed'}>
      <TvRow id="channels" title={t('library.channels')} items={(subs ?? []).map(channelCard)} />
      <AsyncRow id="feed" title={t('home.fromSubscriptions')} load={load} grid autofocus />
    </TvPage>
  );
}
