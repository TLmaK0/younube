import type { MouseEvent } from 'react';
import type { VideoCard } from '../../../server/src/types';
import { useT } from '../app/context';
import { useCardActions } from '../app/useCardActions';
import { Icon } from './Icon';

export function Badge({ video }: { video: VideoCard }) {
  const t = useT();
  if (video.live) return <span className="badge live">{t('card.live')}</span>;
  return video.duration ? <span className="badge">{video.duration}</span> : null;
}

// YouTube's hover buttons on a thumbnail: "Ver más tarde" and "Añadir a la cola". They sit inside
// the card's link, so a press runs the action and never opens the video.
function HoverActions({ video }: { video: VideoCard }) {
  const t = useT();
  const a = useCardActions(video);
  const press = (run: () => void) => (e: MouseEvent) => (e.preventDefault(), e.stopPropagation(), run());
  return (
    <div className="thumb-actions">
      <button className="thumb-action" aria-label={t('card.watchLater')} onClick={press(a.watchLater)}>
        <Icon name="watchLaterOutline" size={20} />
      </button>
      <button className="thumb-action" aria-label={t('card.queue')} onClick={press(a.queue)}>
        <Icon name="playlist" size={20} />
      </button>
    </div>
  );
}

export function Thumb({ video }: { video: VideoCard }) {
  return (
    <div className="thumb">
      <img src={video.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
      <Badge video={video} />
      <HoverActions video={video} />
    </div>
  );
}
