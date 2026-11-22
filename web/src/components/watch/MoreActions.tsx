import { useState } from 'react';
import type { VideoDetails } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { Icon } from '../Icon';

export const shareUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const copyLink = (id: string) => void navigator.clipboard?.writeText(shareUrl(id));

interface MenuProps {
  run: (a: () => void) => () => void;
  video: VideoDetails;
  onSave: () => void;
}

function MoreMenu({ run, video, onSave }: MenuProps) {
  const t = useT();
  return (
    <ul className="popup-menu" role="menu" data-testid="more-menu">
      <li role="menuitem" onClick={run(onSave)}>
        <Icon name="bookmark" /> {t('library.save')}
      </li>
      <li role="menuitem" onClick={run(() => copyLink(video.id))}>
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
