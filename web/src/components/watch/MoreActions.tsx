import { useState } from 'react';
import type { VideoDetails } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { notify } from '../../app/local';
import { useCardActions } from '../../app/useCardActions';
import { cardOf } from '../../lib/library';
import { Icon } from '../Icon';

const shareUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;

// Confirmed by a toast either way: a refused clipboard (plain-http LAN) says so instead of nothing.
const copyLink = (id: string) =>
  Promise.resolve()
    .then(() => navigator.clipboard.writeText(shareUrl(id)))
    .then(
      () => notify('share.copied'),
      () => notify('watch.copyFailed'),
    );

interface MenuProps {
  run: (a: () => void) => () => void;
  video: VideoDetails;
  onSave: () => void;
}

function MoreMenu({ run, video, onSave }: MenuProps) {
  const t = useT();
  const { queue } = useCardActions(cardOf(video));
  return (
    <ul className="popup-menu" role="menu" data-testid="more-menu">
      <li role="menuitem" onClick={run(onSave)}>
        <Icon name="bookmark" /> {t('library.save')}
      </li>
      <li role="menuitem" onClick={run(queue)}>
        <Icon name="playlist" /> {t('card.queue')}
      </li>
      <li role="menuitem" onClick={run(() => void copyLink(video.id))}>
        <Icon name="link" /> {t('watch.copyLink')}
      </li>
    </ul>
  );
}

// The "⋯" at the end of youtube.com's action row, with the entries Clearplay can honour.
export function MoreActions({ video, onSave }: { video: VideoDetails; onSave: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const run = (action: () => void) => () => (setOpen(false), action());
  return (
    <span className="popup-anchor" onMouseLeave={() => setOpen(false)}>
      <button
        className="pill icon-pill"
        data-testid="more-actions"
        aria-label={t('watch.moreActions')}
        title={t('watch.moreActions')}
        onClick={() => setOpen(!open)}
      >
        <Icon name="moreHoriz" />
      </button>
      {open && <MoreMenu run={run} video={video} onSave={onSave} />}
    </span>
  );
}
