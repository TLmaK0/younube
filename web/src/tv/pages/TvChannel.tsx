import { useParams } from 'react-router-dom';
import type { ChannelHeader } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useAsync } from '../../app/useAsync';
import { Avatar } from '../../components/Avatar';
import { Failure } from '../../components/Failure';
import { SubscribeButton } from '../../components/library/SubscribeButton';
import { channelVideos } from '../loaders';
import { TvPage } from '../TvPage';
import type { TvItem } from '../TvCard';
import { TvRow } from '../TvRow';

function Header({ header }: { header: ChannelHeader }) {
  return (
    <header className="tv-channel-header" data-testid="tv-channel-header">
      <Avatar src={header.avatar} name={header.name} size={128} />
      <div>
        <h1>{header.name}</h1>
        <p className="tv-meta">
          {[header.handle, header.subscribers, header.videos].filter(Boolean).join(' • ')}
        </p>
        <SubscribeButton channel={header} />
      </div>
    </header>
  );
}

function Videos({ items }: { items: TvItem[] }) {
  const t = useT();
  if (!items.length) return <p className="tv-empty">{t('channel.empty')}</p>;
  return <TvRow id="channel" title={t('channel.videos')} items={items} autofocus />;
}

// A channel on the TV: its header and a row of its latest videos.
export function TvChannel() {
  const id = useParams().id ?? '';
  const page = useAsync(() => channelVideos(id), id);
  if (page.state === 'failed') return <Failure reason={page.reason} retry={page.retry} />;
  return (
    <TvPage id="channel-page" ready={page.state === 'ready'}>
      {page.state === 'ready' && (
        <>
          <Header header={page.data.header} />
          <Videos items={page.data.items} />
        </>
      )}
    </TvPage>
  );
}
