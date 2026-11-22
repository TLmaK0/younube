import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Card } from '../../../server/src/types';
import { useApp, useT } from '../app/context';
import { useLibrary } from '../app/library';
import { hiddenVideos, useLocal } from '../app/local';
import { usePaged } from '../app/usePaged';
import { Chips } from '../components/Chips';
import { PagedList } from '../components/PagedList';
import { SearchFiltersButton } from '../components/SearchFiltersDialog';
import { ChannelRow, PlaylistRow, VideoRow } from '../components/SearchRows';
import { ShortsShelf } from '../components/ShortsShelf';
import { searchFirst, searchMore } from '../lib/endpoints';
import { groupShorts, type Block } from '../lib/results';
import { activeChip, chipState, searchChips, unwatchedOnly, type ChipKey } from '../lib/searchChips';
import { filterQuery, readSearch, resultsParams, toggle, type FilterKey } from '../lib/searchFilters';
import '../styles/results.css';

function BlockView({ block }: { block: Block }) {
  if (block.kind === 'shorts') return <ShortsShelf shorts={block.shorts} />;
  const card = block.card;
  if (card.kind === 'channel') return <ChannelRow channel={card} />;
  return card.kind === 'playlist' ? <PlaylistRow playlist={card} /> : <VideoRow video={card} />;
}

function useSearch() {
  const [params, setParams] = useSearchParams();
  const q = params.get('search_query') ?? '';
  const state = useMemo(() => readSearch(params), [params]);
  const { restricted } = useApp();
  const wire = new URLSearchParams(filterQuery(state.filters)).toString();
  const first = useCallback(() => searchFirst(q, state.filters, restricted), [q, state.filters, restricted]);
  const paged = usePaged<Card>(first, searchMore, `${q}|${wire}|${restricted}`);
  const pickChip = (chip: ChipKey | '') => setParams(resultsParams(q, chipState(chip || 'all')));
  const pickFilter = (key: FilterKey, value: string) =>
    setParams(resultsParams(q, { ...state, filters: toggle(state.filters, key, value) }));
  return { state, paged, pickChip, pickFilter };
}

type Search = ReturnType<typeof useSearch>;

function Header({ state, pickChip, pickFilter }: Omit<Search, 'paged'>) {
  const t = useT();
  return (
    <div className="results-header">
      <Chips
        chips={searchChips.map(([key, label]) => ({ key, label: t(label) }))}
        active={activeChip(state)}
        onPick={pickChip}
      />
      <SearchFiltersButton filters={state.filters} onPick={pickFilter} />
    </div>
  );
}

// What the list shows: minus the videos hidden from the ⋮ menu, minus history under "No visto".
function useVisible(items: Card[], unwatched: boolean): Card[] {
  const hidden = useLocal(hiddenVideos);
  const history = useLibrary().library?.history;
  const visible = items.filter((c) => !hidden.includes(c.id));
  return unwatched ? unwatchedOnly(visible, history) : visible;
}

export function Results() {
  const t = useT();
  const { paged, ...search } = useSearch();
  const items = useVisible(paged.items, search.state.unwatched);
  return (
    <div className="results">
      <Header {...search} />
      <PagedList paged={paged} empty={t('search.empty')}>
        {groupShorts(items).map((b, i) => (
          <BlockView key={b.kind === 'card' ? `${b.card.kind}-${b.card.id}-${i}` : `shorts-${i}`} block={b} />
        ))}
      </PagedList>
    </div>
  );
}
