import { useT } from '../app/context';
import { Icon } from './Icon';

// YouTube's "((•)) EN DIRECTO" pill under a live search result's description.
export function LiveBadge() {
  const t = useT();
  return (
    <span className="live-badge" data-testid="live-badge">
      <Icon name="live" size={12} />
      {t('card.live')}
    </span>
  );
}

// The "≡ 75 vídeos" badge over a playlist's stacked thumbnail.
export function PlaylistCount({ count }: { count?: string }) {
  if (!count) return null;
  return (
    <span className="badge">
      <Icon name="playlist" size={16} />
      {count}
    </span>
  );
}
