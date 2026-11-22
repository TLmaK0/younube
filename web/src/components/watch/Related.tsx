import { Link } from 'react-router-dom';
import type { Card, VideoCard } from '../../../../server/src/types';
import { Thumb } from '../Thumb';

export function CompactVideo({ video, extra }: { video: VideoCard; extra?: string }) {
  return (
    <Link to={`/watch?v=${video.id}${extra ?? ''}`} className="compact" data-testid="related">
      <Thumb video={video} />
      <div className="compact-body">
        <h3>{video.title}</h3>
        {video.channel && <p className="meta">{video.channel.name}</p>}
        <p className="meta">{[video.views, video.published].filter(Boolean).join(' • ')}</p>
      </div>
    </Link>
  );
}

export function Related({ items }: { items: Card[] }) {
  return (
    <div className="related">
      {items
        .filter((c): c is VideoCard => c.kind === 'video')
        .map((v) => (
          <CompactVideo key={v.id} video={v} />
        ))}
    </div>
  );
}
