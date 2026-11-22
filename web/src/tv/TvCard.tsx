import { Link } from 'react-router-dom';
import type { ChannelCard, VideoCard } from '../../../server/src/types';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Thumb';

export type TvItem = VideoCard | ChannelCard;

interface Props<T> {
  item: T;
  /** unique per page, so focus can come back to this card */
  focusId: string;
  autofocus?: boolean;
}

const focusAttrs = (focusId: string, autofocus?: boolean) => ({
  'data-tv-id': focusId,
  'data-tv-autofocus': autofocus || undefined,
});

function VideoTile({ item, focusId, autofocus }: Props<VideoCard>) {
  return (
    <Link
      to={`/tv/watch?v=${item.id}`}
      className="tv-card"
      data-testid="tv-video"
      {...focusAttrs(focusId, autofocus)}
    >
      <div className="tv-thumb">
        <img src={item.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
        <Badge video={item} />
      </div>
      <h3>{item.title}</h3>
      <p className="tv-meta">{item.channel?.name}</p>
      <p className="tv-meta">{[item.views, item.published].filter(Boolean).join(' • ')}</p>
    </Link>
  );
}

function ChannelTile({ item, focusId, autofocus }: Props<ChannelCard>) {
  return (
    <Link
      to={`/tv/channel/${item.id}`}
      className="tv-card tv-channel-card"
      data-testid="tv-channel"
      {...focusAttrs(focusId, autofocus)}
    >
      <div className="tv-thumb tv-avatar">
        <Avatar src={item.avatar} name={item.name} size={160} />
      </div>
      <h3>{item.name}</h3>
      <p className="tv-meta">{item.subscribers}</p>
    </Link>
  );
}

export function TvCard(props: Props<TvItem>) {
  const { item } = props;
  return item.kind === 'video' ? (
    <VideoTile {...props} item={item} />
  ) : (
    <ChannelTile {...props} item={item} />
  );
}
