import { Link } from 'react-router-dom';
import type { Card, PlaylistCard, VideoCard } from '../../../server/src/types';
import { Avatar } from './Avatar';
import { ChannelName } from './ChannelName';
import { ShortTile } from './ShortsShelf';
import { Thumb } from './Thumb';

function GridVideo({ video, hideChannel }: { video: VideoCard; hideChannel?: boolean }) {
  return (
    <Link to={`/watch?v=${video.id}`} className="grid-card" data-testid="grid-video">
      <Thumb video={video} />
      <div className="grid-details">
        {!hideChannel && video.channel && (
          <Avatar src={video.channel.avatar} name={video.channel.name} size={36} />
        )}
        <div className="grid-text">
          <h3>{video.title}</h3>
          {!hideChannel && video.channel && <ChannelName channel={video.channel} />}
          <p className="meta">{[video.views, video.published].filter(Boolean).join(' • ')}</p>
        </div>
      </div>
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
