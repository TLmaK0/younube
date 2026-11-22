import { Link } from 'react-router-dom';
import type { Card, PlaylistCard, VideoCard } from '../../../server/src/types';
import { useHidden } from '../app/useCardActions';
import { Avatar } from './Avatar';
import { CardMenu } from './cards/CardMenu';
import { ChannelName } from './ChannelName';
import { ShortTile } from './ShortsShelf';
import { Thumb } from './Thumb';

function GridDetails({ video, hideChannel }: { video: VideoCard; hideChannel?: boolean }) {
  const channel = hideChannel ? undefined : video.channel;
  return (
    <div className="grid-details">
      {channel && <Avatar src={channel.avatar} name={channel.name} size={36} />}
      <div className="grid-text">
        <h3>{video.title}</h3>
        {channel && <ChannelName channel={channel} />}
        <p className="meta">{[video.views, video.published].filter(Boolean).join(' • ')}</p>
      </div>
      <CardMenu video={video} />
    </div>
  );
}

function GridVideo({ video, hideChannel }: { video: VideoCard; hideChannel?: boolean }) {
  if (useHidden(video.id)) return null;
  return (
    <Link to={`/watch?v=${video.id}`} className="grid-card" data-testid="grid-video">
      <Thumb video={video} />
      <GridDetails video={video} hideChannel={hideChannel} />
    </Link>
  );
}

function GridPlaylist({ playlist }: { playlist: PlaylistCard }) {
  return (
    <Link to={`/playlist?list=${playlist.id}`} className="grid-card" data-testid="grid-playlist">
      <div className="thumb stacked">
        <img src={playlist.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
        {playlist.count && <span className="badge">{playlist.count}</span>}
      </div>
      <div className="grid-text">
        <h3>{playlist.title}</h3>
        {playlist.channel && <p className="meta">{playlist.channel.name}</p>}
      </div>
    </Link>
  );
}

function GridItem({ card, hideChannel }: { card: Card; hideChannel?: boolean }) {
  if (card.kind === 'video') return <GridVideo video={card} hideChannel={hideChannel} />;
  if (card.kind === 'playlist') return <GridPlaylist playlist={card} />;
  return card.kind === 'short' ? <ShortTile short={card} /> : null;
}

export function Grid({
  cards,
  hideChannel,
  shorts,
}: {
  cards: Card[];
  hideChannel?: boolean;
  shorts?: boolean;
}) {
  return (
    <div className={shorts ? 'shorts-grid' : 'grid'}>
      {cards.map((c, i) => (
        <GridItem key={`${c.id}-${i}`} card={c} hideChannel={hideChannel} />
      ))}
    </div>
  );
}
