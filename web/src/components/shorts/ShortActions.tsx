import { Link } from 'react-router-dom';
import type { VideoDetails } from '../../../../server/src/types';
import { useApp, useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { useAsync } from '../../app/useAsync';
import { videoOf } from '../../lib/endpoints';
import { cardOf, has } from '../../lib/library';
import { compact } from '../../lib/text';
import { Avatar } from '../Avatar';
import { Icon } from '../Icon';

function Like({ video }: { video: VideoDetails }) {
  const { lang } = useApp();
  const { library, act } = useLibrary();
  const liked = has(library?.liked, video.id);
  return (
    <button
      className={`short-action${liked ? ' on' : ''}`}
      data-testid="short-like"
      onClick={() => (liked ? act.remove('liked', video.id) : act.add('liked', cardOf(video)))}
    >
      <Icon name="like" />
      <span>{compact(video.likes, lang)}</span>
    </button>
  );
}

function Info({ video }: { video: VideoDetails }) {
  return (
    <div className="short-info">
      <Link to={`/channel/${video.channel.id}`} className="short-owner">
        <Avatar src={video.channel.avatar} name={video.channel.name} size={32} /> {video.channel.name}
      </Link>
      <p data-testid="short-title">{video.title}</p>
    </div>
  );
}

export function ShortActions({ id, onComments }: { id: string; onComments: () => void }) {
  const t = useT();
  const video = useAsync(() => videoOf(id), id);
  if (video.state !== 'ready') return null;
  return (
    <>
      <Info video={video.data} />
      <div className="short-actions">
        <Like video={video.data} />
        <button className="short-action" onClick={onComments} aria-label={t('watch.comments')}>
          <Icon name="comment" />
        </button>
      </div>
    </>
  );
}
