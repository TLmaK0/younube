import { Link } from 'react-router-dom';
import type { FeaturedVideo } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { Icon } from '../Icon';

function Text({ video, to }: { video: FeaturedVideo; to: string }) {
  const t = useT();
  return (
    <div className="featured-text">
      <Link to={to} className="featured-title">
        {video.title}
      </Link>
      <p className="meta">{[video.views, video.published].filter(Boolean).join(' • ')}</p>
      {video.description && <p className="featured-description">{video.description}</p>}
      <Link to={to} className="featured-more">
        {t('channel.readMore')}
      </Link>
    </div>
  );
}

// The home tab's featured video: a player-sized thumbnail with its title, counts and description.
export function Featured({ video }: { video: FeaturedVideo }) {
  const to = `/watch?v=${video.id}`;
  return (
    <section className="featured" data-testid="channel-featured">
      <Link to={to} className="featured-thumb">
        <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" referrerPolicy="no-referrer" />
        <span className="featured-play">
          <Icon name="play" />
        </span>
      </Link>
      <Text video={video} to={to} />
    </section>
  );
}
