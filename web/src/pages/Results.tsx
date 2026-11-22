import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Card } from '../../../server/src/types';
import { useApp, useT } from '../app/context';
import { hiddenVideos, useLocal } from '../app/local';
import { usePaged } from '../app/usePaged';
import { Chips } from '../components/Chips';
import { PagedList } from '../components/PagedList';
import { ChannelRow, PlaylistRow, VideoRow } from '../components/SearchRows';
import { ShortsShelf } from '../components/ShortsShelf';
import { searchFirst, searchMore, type SearchKind } from '../lib/endpoints';
import type { TextKey } from '../lib/i18n';
import { groupShorts, type Block } from '../lib/results';

const kinds: [SearchKind, TextKey][] = [
  ['all', 'search.all'],
  ['video', 'search.videos'],
  ['shorts', 'search.shorts'],
  ['channel', 'search.channels'],
  ['playlist', 'search.playlists'],
  ['live', 'search.live'],
];

function BlockView({ block }: { block: Block }) {
  if (block.kind === 'shorts') return <ShortsShelf shorts={block.shorts} />;
  const card = block.card;
  if (card.kind === 'channel') return <ChannelRow channel={card} />;
  return card.kind === 'playlist' ? <PlaylistRow playlist={card} /> : <VideoRow video={card} />;
}

function useSearch() {
  const [params, setParams] = useSearchParams();
  const q = params.get('search_query') ?? '';
  const kind = (params.get('sp') ?? 'all') as SearchKind;
  const { restricted } = useApp();
  const first = useCallback(() => searchFirst(q, kind, restricted), [q, kind, restricted]);
  const paged = usePaged<Card>(first, searchMore, `${q}|${kind}|${restricted}`);
  const pick = (k: SearchKind) => setParams({ search_query: q, ...(k === 'all' ? {} : { sp: k }) });
  return { kind, paged, pick };
}

export function Results() {
  const t = useT();
  const { kind, paged, pick } = useSearch();
  const hidden = useLocal(hiddenVideos);
  const visible = paged.items.filter((c) => !hidden.includes(c.id));
  return (
    <div className="results">
      <Chips chips={kinds.map(([key, label]) => ({ key, label: t(label) }))} active={kind} onPick={pick} />
      <PagedList paged={paged} empty={t('search.empty')}>
        {groupShorts(visible).map((b, i) => (
          <BlockView key={b.kind === 'card' ? `${b.card.kind}-${b.card.id}-${i}` : `shorts-${i}`} block={b} />
        ))}
      </PagedList>
    </div>
  );
}
