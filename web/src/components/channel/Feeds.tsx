import { useCallback, useState } from 'react';
import type { Card, ChannelSort, FeedTab } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { usePaged } from '../../app/usePaged';
import { channelMore } from '../../lib/endpoints';
import { channelSearch, channelTab } from '../../lib/channelApi';
import { Chips } from '../Chips';
import { Grid } from '../Grid';
import { PagedList } from '../PagedList';
import { PlaylistRow, VideoRow } from '../SearchRows';

function SortChips({ sort, onSort }: { sort: ChannelSort; onSort: (s: ChannelSort) => void }) {
  const t = useT();
  const chips = [
    { key: 'latest' as const, label: t('channel.sortLatest') },
    { key: 'popular' as const, label: t('channel.sortPopular') },
    { key: 'oldest' as const, label: t('channel.sortOldest') },
  ];
  return <Chips chips={chips} active={sort} onPick={onSort} />;
}

interface TabProps {
  refId: string;
  tab: FeedTab;
  sort: ChannelSort;
  onSort: (s: ChannelSort) => void;
}

// Vídeos, Shorts, En directo, Pódcasts and Listas: a paged grid, sortable where YouTube offers it.
export function TabFeed({ refId, tab, sort, onSort }: TabProps) {
  const t = useT();
  const [sortable, setSortable] = useState(false);
  const first = useCallback(
    () => channelTab(refId, tab, sort).then((p) => (setSortable(!!p.sortable), p)),
    [refId, tab, sort],
  );
  const paged = usePaged<Card>(first, channelMore, `${refId}|${tab}|${sort}`);
  return (
    <PagedList paged={paged} empty={t('channel.empty')}>
      {sortable && <SortChips sort={sort} onSort={onSort} />}
      <Grid cards={paged.items} hideChannel shorts={tab === 'shorts'} />
    </PagedList>
  );
}

function ResultRow({ card }: { card: Card }) {
  if (card.kind === 'video') return <VideoRow video={card} />;
  return card.kind === 'playlist' ? <PlaylistRow playlist={card} /> : null;
}

// The results of the magnifier: YouTube lists them as rows, like a search page.
export function SearchFeed({ refId, query }: { refId: string; query: string }) {
  const t = useT();
  const first = useCallback(() => channelSearch(refId, query), [refId, query]);
  const paged = usePaged<Card>(first, channelMore, `${refId}|search|${query}`);
  return (
    <div className="channel-results" data-testid="channel-results">
      <PagedList paged={paged} empty={t('channel.searchEmpty', { q: query })}>
        {paged.items.map((c, i) => (
          <ResultRow key={`${c.id}-${i}`} card={c} />
        ))}
      </PagedList>
    </div>
  );
}
