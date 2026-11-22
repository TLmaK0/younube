import { useCallback, useState } from 'react';
import type { Card, VideoDetails } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { usePaged } from '../../app/usePaged';
import { channelMore, channelOf, relatedMore } from '../../lib/endpoints';
import { filterRelated, relatedChips, videosOf, type RelatedChip } from '../../lib/watch';
import { Chips } from '../Chips';
import { PagedFooter, PagedList } from '../PagedList';
import { Related } from './Related';

// "Todo" and "Relacionado": YouTube's watch-next list, growing as it scrolls.
function WatchNext({ video, chip }: { video: VideoDetails; chip: RelatedChip }) {
  const first = useCallback(
    () => Promise.resolve({ items: video.related, continuation: video.relatedContinuation }),
    [video],
  );
  const paged = usePaged<Card>(first, relatedMore, video.id);
  const items = filterRelated(videosOf(paged.items, video.id), chip, video.channel.id);
  return (
    <>
      <Related items={items} />
      <PagedFooter paged={paged} />
    </>
  );
}

// "De <canal>": the owner's latest uploads.
function ChannelVideos({ video }: { video: VideoDetails }) {
  const t = useT();
  const owner = video.channel;
  const first = useCallback(() => channelOf(owner.id, 'videos'), [owner.id]);
  const paged = usePaged<Card>(first, channelMore, `channel:${owner.id}`);
  const items = videosOf(paged.items, video.id).map((v) => ({ ...v, channel: v.channel ?? owner }));
  return (
    <PagedList paged={paged} empty={t('related.empty')}>
      <Related items={items} />
    </PagedList>
  );
}

// "Vistos recientemente": this household's own history, which never leaves the machine.
function RecentVideos({ current }: { current: string }) {
  const t = useT();
  const { library } = useLibrary();
  const items = (library?.history ?? []).filter((v) => v.id !== current);
  return items.length ? <Related items={items} /> : <p className="empty">{t('related.empty')}</p>;
}

function Body({ chip, video }: { chip: RelatedChip; video: VideoDetails }) {
  if (chip === 'channel') return <ChannelVideos video={video} />;
  if (chip === 'recent') return <RecentVideos current={video.id} />;
  return <WatchNext video={video} chip={chip} />;
}

export function RelatedPanel({ video }: { video: VideoDetails }) {
  const t = useT();
  const { library } = useLibrary();
  const [chip, setChip] = useState<RelatedChip>('all');
  const keys = relatedChips(!!library?.history.some((v) => v.id !== video.id));
  const chips = keys.map((key) => ({ key, label: t(`related.${key}`, { name: video.channel.name }) }));
  return (
    <div className="related-panel" data-testid="related-panel">
      <Chips chips={chips} active={chip} onPick={setChip} />
      <Body chip={chip} video={video} />
    </div>
  );
}
