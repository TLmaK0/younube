import { useEffect, useState } from 'react';
import type { VideoDetails } from '../../../../server/src/types';
import { useApp, useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { cardOf, has } from '../../lib/library';
import { compact } from '../../lib/text';
import { Icon } from '../Icon';

// YouTube's like pill: the thumb toggles the local like, the count is YouTube's.
function useLike(video: VideoDetails) {
  const { library, act } = useLibrary();
  const liked = has(library?.liked, video.id);
  const toggle = () => (liked ? act.remove('liked', video.id) : act.add('liked', cardOf(video)));
  return { liked, toggle };
}

export function LikeButton({ video }: { video: VideoDetails }) {
  const t = useT();
  const { lang } = useApp();
  const { liked, toggle } = useLike(video);
  return (
    <button
      className={`pill like-pill${liked ? ' active' : ''}`}
      data-testid="like"
      aria-pressed={liked}
      title={t('nav.liked')}
      onClick={toggle}
    >
      <Icon name="like" /> {compact(video.likes, lang)}
      <span className="pill-sep" />
      <Icon name="dislike" />
    </button>
  );
}

function Toggle({ label, on, flip }: { label: string; on: boolean; flip: () => void }) {
  return (
    <li onClick={flip}>
      <input type="checkbox" readOnly checked={on} /> {label}
    </li>
  );
}

function PlaylistToggles({ video }: { video: VideoDetails }) {
  const { library, act } = useLibrary();
  const card = cardOf(video);
  return (
    <>
      {library?.playlists.map((p) => {
        const on = has(p.videos, video.id);
        const flip = () => (on ? act.removeFromPlaylist(p.id, video.id) : act.addToPlaylist(p.id, card));
        return <Toggle key={p.id} label={p.title} on={on} flip={flip} />;
      })}
    </>
  );
}

function PlaylistMenu({ video, close }: { video: VideoDetails; close: () => void }) {
  const t = useT();
  const { library, act } = useLibrary();
  const saved = has(library?.watchLater, video.id);
  const flip = () => (saved ? act.remove('watch-later', video.id) : act.add('watch-later', cardOf(video)));
  return (
    <ul className="popup-menu" data-testid="save-menu" onMouseLeave={close}>
      <Toggle label={t('nav.watchLater')} on={saved} flip={flip} />
      <PlaylistToggles video={video} />
    </ul>
  );
}

export function SaveButton({ video }: { video: VideoDetails }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <span className="popup-anchor">
      <button className="pill" data-testid="save" onClick={() => setOpen(!open)}>
        <Icon name="playlistAdd" /> {t('library.save')}
      </button>
      {open && <PlaylistMenu video={video} close={() => setOpen(false)} />}
    </span>
  );
}

// Watching a video records it in the local history, once per video opened.
export function useRecordHistory(video: VideoDetails | undefined): void {
  const { act } = useLibrary();
  useEffect(() => void (video && act.watched(cardOf(video))), [video, act]);
}
