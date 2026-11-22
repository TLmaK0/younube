import { useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import type { Card, ChannelPage, ChannelTab } from '../../../server/src/types';
import { useT } from '../app/context';
import { useAsync } from '../app/useAsync';
import { usePaged } from '../app/usePaged';
import { ChannelHeader } from '../components/channel/ChannelHeader';
import { ChannelTabs } from '../components/channel/ChannelTabs';
import { Featured, Shelves } from '../components/channel/Shelves';
import { Failure } from '../components/Failure';
import { SubscribeButton } from '../components/library/SubscribeButton';
import { Grid } from '../components/Grid';
import { PagedList } from '../components/PagedList';
import { channelMore, channelOf } from '../lib/endpoints';

function TabFeed({ refId, tab }: { refId: string; tab: ChannelTab }) {
  const t = useT();
  const first = useCallback(() => channelOf(refId, tab), [refId, tab]);
  const paged = usePaged<Card>(first, channelMore, `${refId}|${tab}`);
  return (
    <PagedList paged={paged} empty={t('channel.empty')}>
      <Grid cards={paged.items} hideChannel shorts={tab === 'shorts'} />
    </PagedList>
  );
}

function Home({ page }: { page: ChannelPage }) {
  return (
    <>
      {page.featured && <Featured id={page.featured} />}
      <Shelves shelves={page.shelves ?? []} />
    </>
  );
}

function useChannelRef(): string {
  const { id, handle } = useParams();
  return handle ? `@${handle.replace(/^@/, '')}` : (id ?? '');
}

export function Channel() {
  const ref = useChannelRef();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') ?? 'home') as ChannelTab;
  const home = useAsync(() => channelOf(ref, 'home'), ref);
  if (home.state === 'failed') return <Failure reason={home.reason} retry={home.retry} />;
  if (home.state === 'loading') return <div className="spinner" />;
  return (
    <div className="channel">
      <ChannelHeader header={home.data.header} action={<SubscribeButton channel={home.data.header} />} />
      <ChannelTabs active={tab} onPick={(t) => setParams(t === 'home' ? {} : { tab: t })} />
      <div className="channel-content">
        {tab === 'home' ? <Home page={home.data} /> : <TabFeed refId={home.data.header.id} tab={tab} />}
      </div>
    </div>
  );
}
