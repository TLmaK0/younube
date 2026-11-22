import { useParams, useSearchParams } from 'react-router-dom';
import type { ChannelPage, ChannelSort, ChannelTab } from '../../../server/src/types';
import { useAsync } from '../app/useAsync';
import { ChannelHeader } from '../components/channel/ChannelHeader';
import { ChannelTabs } from '../components/channel/ChannelTabs';
import { Featured } from '../components/channel/Featured';
import { SearchFeed, TabFeed } from '../components/channel/Feeds';
import { Posts } from '../components/channel/Posts';
import { ShelfRow } from '../components/channel/ShelfRow';
import { Failure } from '../components/Failure';
import { SubscribeButton } from '../components/library/SubscribeButton';
import { sortOf, viewOf, type ChannelView } from '../lib/channel';
import { channelOf } from '../lib/endpoints';

function Home({ page }: { page: ChannelPage }) {
  return (
    <>
      {page.featured && <Featured video={page.featured} />}
      {(page.shelves ?? []).map((s, i) => (
        <ShelfRow key={`${s.title}-${i}`} shelf={s} />
      ))}
    </>
  );
}

interface BodyProps {
  page: ChannelPage;
  view: ChannelView;
  params: URLSearchParams;
  onSort: (s: ChannelSort) => void;
}

function Body({ page, view, params, onSort }: BodyProps) {
  const id = page.header.id;
  if (view === 'home') return <Home page={page} />;
  if (view === 'posts') return <Posts refId={id} />;
  if (view === 'search') return <SearchFeed refId={id} query={params.get('query') ?? ''} />;
  return <TabFeed refId={id} tab={view} sort={sortOf(params)} onSort={onSort} />;
}

function useChannelRef(): string {
  const { id, handle } = useParams();
  return handle ? `@${handle.replace(/^@/, '')}` : (id ?? '');
}

function useView() {
  const [params, setParams] = useSearchParams();
  const view = viewOf(params);
  const pick = (t: ChannelTab) => setParams(t === 'home' ? {} : { tab: t });
  const onSort = (sort: ChannelSort) => setParams(sort === 'latest' ? { tab: view } : { tab: view, sort });
  return { params, setParams, view, pick, onSort };
}

function Page({ page }: { page: ChannelPage }) {
  const { params, setParams, view, pick, onSort } = useView();
  const { header } = page;
  const tabs = { tabs: header.tabs, active: view, searchable: header.searchable, onPick: pick };
  return (
    <div className="channel">
      <ChannelHeader header={header} action={<SubscribeButton channel={header} />} />
      <ChannelTabs {...tabs} query={params.get('query') ?? ''} onSearch={(query) => setParams({ query })} />
      <div className="channel-content">
        <Body page={page} view={view} params={params} onSort={onSort} />
      </div>
    </div>
  );
}

// A channel, centred in YouTube's column (1070 px at 1440×900 with the guide open, 1284 at most).
export function Channel() {
  const ref = useChannelRef();
  const home = useAsync(() => channelOf(ref, 'home'), ref);
  if (home.state === 'failed') return <Failure reason={home.reason} retry={home.retry} />;
  if (home.state === 'loading') return <div className="spinner" />;
  return (
    <div className="channel-frame">
      <Page page={home.data} />
    </div>
  );
}
