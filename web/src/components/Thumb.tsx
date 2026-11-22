import type { VideoCard } from '../../../server/src/types';
import { useT } from '../app/context';

export function Badge({ video }: { video: VideoCard }) {
  const t = useT();
  if (video.live) return <span className="badge live">{t('card.live')}</span>;
  return video.duration ? <span className="badge">{video.duration}</span> : null;
}

export function Thumb({ video }: { video: VideoCard }) {
  return (
    <div className="thumb">
      <img src={video.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
      <Badge video={video} />
    </div>
  );
}
