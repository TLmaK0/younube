import { Link } from 'react-router-dom';
import type { Card, ChannelCard, PlaylistCard, ShortCard, VideoCard } from '../../../../server/src/types';
import { Avatar } from '../Avatar';
import { Thumb } from '../Thumb';

function RowVideo({ video }: { video: VideoCard }) {
  return (
    <Link to={`/watch?v=${video.id}`} className="row-card" data-testid="row-video">
      <Thumb video={video} />
      <h3>{video.title}</h3>
      <p className="meta">{[video.views, video.published].filter(Boolean).join(' • ')}</p>
    </Link>
  );
}

function RowShort({ short }: { short: ShortCard }) {
  return (
    <Link to={`/shorts/${short.id}`} className="row-card row-short" data-testid="row-short">
      <div className="thumb">
        <img src={short.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
      </div>
      <h3>{short.title}</h3>
      {short.views && <p className="meta">{short.views}</p>}
    </Link>
  );
}

function RowPlaylist({ playlist }: { playlist: PlaylistCard }) {
  return (
    <Link to={`/playlist?list=${playlist.id}`} className="row-card" data-testid="row-playlist">
      <div className="thumb stacked">
        <img src={playlist.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
        {playlist.count && <span className="badge">{playlist.count}</span>}
      </div>
      <h3>{playlist.title}</h3>
    </Link>
  );
}

// "Other channels": a round avatar over the name and the subscribers, as YouTube's GridChannel.
function RowChannel({ channel }: { channel: ChannelCard }) {
  return (
    <Link to={`/channel/${channel.id}`} className="row-card row-channel" data-testid="row-channel">
      <Avatar src={channel.avatar} name={channel.name} size={136} />
      <h3>{channel.name}</h3>
      {channel.subscribers && <p className="meta">{channel.subscribers}</p>}
    </Link>
  );
}

// A card of a channel shelf row: YouTube's smaller 210 px tile.
export function RowCard({ card }: { card: Card }) {
  if (card.kind === 'video') return <RowVideo video={card} />;
  if (card.kind === 'short') return <RowShort short={card} />;
  if (card.kind === 'channel') return <RowChannel channel={card} />;
  return card.kind === 'playlist' ? <RowPlaylist playlist={card} /> : null;
}
