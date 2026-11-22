import type { ChannelRef } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { SubscribeButton } from '../../components/library/SubscribeButton';
import { ChannelRow } from '../../components/SearchRows';

function Entry({ c }: { c: ChannelRef }) {
  return (
    <div className="channel-entry">
      <ChannelRow channel={{ kind: 'channel', id: c.id, name: c.name, avatar: c.avatar }} />
      <SubscribeButton channel={c} />
    </div>
  );
}

export function Channels() {
  const t = useT();
  const subs = useLibrary().library?.subscriptions ?? [];
  return (
    <div className="results">
      <h1 className="feed-title">{t('library.channels')}</h1>
      {subs.length === 0 && <p className="empty">{t('nav.noSubscriptions')}</p>}
      {subs.map((c) => (
        <Entry key={c.id} c={c} />
      ))}
    </div>
  );
}
