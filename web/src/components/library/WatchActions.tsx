import { useEffect, useState } from 'react';
import type { VideoDetails } from '../../../../server/src/types';
import { useApp, useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { cardOf, has } from '../../lib/library';
import { compact } from '../../lib/text';
import { Icon } from '../Icon';
import { MoreActions } from '../watch/MoreActions';

// YouTube's like pill: the thumb toggles the local like, the count is YouTube's.
function useLike(video: VideoDetails) {
  const { library, act } = useLibrary();
  const liked = has(library?.liked, video.id);
  const toggle = () => (liked ? act.remove('liked', video.id) : act.add('liked', cardOf(video)));
  return { liked, toggle };
}

// Split like youtube.com's: the thumb toggles the local like; the dislike half is drawn but, without
// a Google account, has nothing to record.
export function LikeButton({ video }: { video: VideoDetails }) {
  const t = useT();
  const { lang } = useApp();
  const { liked, toggle } = useLike(video);
  return (
    <span className="pill like-pill">
      <button
        className={`like-half${liked ? ' active' : ''}`}
        data-testid="like"
        aria-pressed={liked}
        title={t('watch.like')}
        onClick={toggle}
      >
        <Icon name={liked ? 'like' : 'likeOutline'} /> {compact(video.likes, lang)}
      </button>
      <DislikeHalf />
    </span>
  );
}

function DislikeHalf() {
  const t = useT();
  return (
    <>
      <span className="pill-sep" />
      <span className="dislike-half" title={t('watch.dislike')}>
        <Icon name="dislikeOutline" />
      </span>
    </>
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

function SaveToggle({ onClick }: { onClick: () => void }) {
  const t = useT();
  return (
    <button
      className="pill icon-pill"
      data-testid="save"
      aria-label={t('library.save')}
      title={t('library.save')}
      onClick={onClick}
    >
      <Icon name="bookmark" />
    </button>
  );
}

// The bookmark opens the save menu; the "⋯" next to it offers "Guardar" too, like youtube.com.
export function SaveButton({ video }: { video: VideoDetails }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <span className="popup-anchor">
        <SaveToggle onClick={() => setOpen(!open)} />
        {open && <PlaylistMenu video={video} close={() => setOpen(false)} />}
      </span>
      <MoreActions video={video} onSave={() => setOpen(true)} />
    </>
  );
}

// Watching a video records it in the local history, once per video opened.
export function useRecordHistory(video: VideoDetails | undefined): void {
  const { act } = useLibrary();
  useEffect(() => void (video && act.watched(cardOf(video))), [video, act]);
}
