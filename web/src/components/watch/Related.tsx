import { Link } from 'react-router-dom';
import type { VideoCard } from '../../../../server/src/types';
import { useHidden } from '../../app/useCardActions';
import { CardMenu } from '../cards/CardMenu';
import { Icon } from '../Icon';
import { Thumb } from '../Thumb';

// "▷ 808 M  hace 17 a", the line under the channel on youtube.com's watch-next cards.
function CompactStats({ video }: { video: VideoCard }) {
  if (!video.views && !video.published) return null;
  return (
    <p className="meta compact-stats" data-testid="related-views">
      {video.views && <Icon name="playOutline" size={14} />}
      <span>{video.views}</span>
      <span>{video.published}</span>
    </p>
  );
}

export function CompactVideo({ video, extra }: { video: VideoCard; extra?: string }) {
  if (useHidden(video.id)) return null;
  return (
    <Link to={`/watch?v=${video.id}${extra ?? ''}`} className="compact" data-testid="related">
      <Thumb video={video} />
      <div className="compact-body">
        <h3>{video.title}</h3>
        {video.channel && (
          <p className="meta compact-channel" data-testid="related-channel">
            {video.channel.name} {video.channel.verified && <Icon name="verified" size={14} />}
          </p>
        )}
        <CompactStats video={video} />
      </div>
      <CardMenu video={video} />
    </Link>
  );
}

export function Related({ items }: { items: VideoCard[] }) {
  return (
    <div className="related">
      {items.map((v) => (
        <CompactVideo key={v.id} video={v} />
      ))}
    </div>
  );
}
