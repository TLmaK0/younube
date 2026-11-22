import type { VideoCard } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { has } from '../../lib/library';
import { NewPlaylist } from '../../pages/library/Playlists';
import { Dialog } from '../Dialog';

interface Row {
  id: string;
  label: string;
  on: boolean;
  flip: () => void;
}

function useRows(video: VideoCard): Row[] {
  const t = useT();
  const { library, act } = useLibrary();
  const saved = has(library?.watchLater, video.id);
  const watchLater: Row = {
    id: 'WL',
    label: t('nav.watchLater'),
    on: saved,
    flip: () => (saved ? act.remove('watch-later', video.id) : act.add('watch-later', video)),
  };
  const lists = (library?.playlists ?? []).map((p) => {
    const on = has(p.videos, video.id);
    const flip = () => (on ? act.removeFromPlaylist(p.id, video.id) : act.addToPlaylist(p.id, video));
    return { id: p.id, label: p.title, on, flip };
  });
  return [watchLater, ...lists];
}

// "Guardar vídeo en...": Watch later and every local playlist, ticked where the video already is.
export function SaveDialog({ video, close }: { video: VideoCard; close: () => void }) {
  const t = useT();
  return (
    <Dialog title={t('save.title')} close={close} testId="save-dialog">
      <ul className="save-list">
        {useRows(video).map((r) => (
          <li key={r.id}>
            <label>
              <input type="checkbox" checked={r.on} onChange={r.flip} /> {r.label}
            </label>
          </li>
        ))}
      </ul>
      <NewPlaylist />
    </Dialog>
  );
}
