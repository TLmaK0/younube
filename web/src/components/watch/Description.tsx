import { useState } from 'react';
import type { VideoDetails } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { RichText } from '../RichText';

function Toggle({ open, setOpen }: { open: boolean; setOpen: (o: boolean) => void }) {
  const t = useT();
  return (
    <button className="description-toggle" onClick={(e) => (e.stopPropagation(), setOpen(!open))}>
      {t(open ? 'watch.less' : 'watch.more')}
    </button>
  );
}

// YouTube's grey description box: collapsed to a few lines, expands on click.
export function Description({ video, onSeek }: { video: VideoDetails; onSeek: (s: number) => void }) {
  const [open, setOpen] = useState(false);
  const meta = [video.views, open ? video.published : video.relative].filter(Boolean).join('  ');
  return (
    <div
      className={`description${open ? ' open' : ''}`}
      data-testid="description"
      onClick={() => setOpen(true)}
    >
      <p className="description-meta">{meta}</p>
      <div className="description-text">
        <RichText text={video.description} onSeek={onSeek} />
      </div>
      <Toggle open={open} setOpen={setOpen} />
    </div>
  );
}
