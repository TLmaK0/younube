import { Link } from 'react-router-dom';
import type { ChannelCard, PlaylistCard, VideoCard } from '../../../server/src/types';
import { useT } from '../app/context';
import { playlistHref } from '../lib/results';
import { Avatar } from './Avatar';
import { CardMenu } from './cards/CardMenu';
import { ChannelName } from './ChannelName';
import { LiveBadge, PlaylistCount } from './RowBadges';
import { Thumb } from './Thumb';

function Meta({ video }: { video: VideoCard }) {
  return <p className="meta">{[video.views, video.published].filter(Boolean).join(' • ')}</p>;
}

export function VideoRow({ video, extra }: { video: VideoCard; extra?: string }) {
  return (
    <Link to={`/watch?v=${video.id}${extra ?? ''}`} className="row video-row" data-testid="result-video">
      <Thumb video={video} />
      <div className="row-body">
        <h3 className="row-title">{video.title}</h3>
        <Meta video={video} />
        {video.channel && (
          <div className="row-channel">
            <Avatar src={video.channel.avatar} name={video.channel.name} size={24} />
            <ChannelName channel={video.channel} />
          </div>
        )}
        {video.snippet && <p className="snippet">{video.snippet}</p>}
        {video.live && <LiveBadge />}
      </div>
      <CardMenu video={video} />
    </Link>
  );
}

export function ChannelRow({ channel }: { channel: ChannelCard }) {
  return (
    <Link to={`/channel/${channel.id}`} className="row channel-row" data-testid="result-channel">
      <div className="channel-row-avatar">
        <Avatar src={channel.avatar} name={channel.name} size={136} />
      </div>
      <div className="row-body">
        <h3 className="row-title">{channel.name}</h3>
        <p className="meta">{[channel.handle, channel.subscribers].filter(Boolean).join(' • ')}</p>
        {channel.description && <p className="snippet">{channel.description}</p>}
      </div>
    </Link>
  );
}

export function PlaylistRow({ playlist }: { playlist: PlaylistCard }) {
  const t = useT();
  return (
    <Link to={playlistHref(playlist.id)} className="row playlist-row" data-testid="result-playlist">
      <div className="thumb stacked">
        <img src={playlist.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
        <PlaylistCount count={playlist.count} />
      </div>
      <div className="row-body">
        <h3 className="row-title">{playlist.title}</h3>
        <p className="meta">
          {[playlist.channel?.name, t('search.playlistKind')].filter(Boolean).join(' • ')}
        </p>
      </div>
    </Link>
  );
}
