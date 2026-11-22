import { Link } from 'react-router-dom';
import type { VideoDetails } from '../../../../server/src/types';
import { useApp, useT } from '../../app/context';
import { compact } from '../../lib/text';
import { Avatar } from '../Avatar';
import { Icon } from '../Icon';
import type { ReactNode } from 'react';

function Owner({ video, action }: { video: VideoDetails; action?: ReactNode }) {
  const c = video.channel;
  return (
    <div className="owner">
      <Link to={`/channel/${c.id}`}>
        <Avatar src={c.avatar} name={c.name} size={40} />
      </Link>
      <div className="owner-text">
        <Link to={`/channel/${c.id}`} className="owner-name" data-testid="owner-name">
          {c.name} {c.verified && <Icon name="verified" size={14} />}
        </Link>
        <span className="meta">{c.subscribers}</span>
      </div>
      {action}
    </div>
  );
}

function Actions({ video, extra }: { video: VideoDetails; extra?: ReactNode }) {
  const t = useT();
  const { lang } = useApp();
  const share = () => void navigator.clipboard?.writeText(`https://www.youtube.com/watch?v=${video.id}`);
  return (
    <div className="actions">
      <span className="pill like-pill">
        <Icon name="like" /> {compact(video.likes, lang)}
        <span className="pill-sep" />
        <Icon name="dislike" />
      </span>
      <button className="pill" onClick={share} title={t('watch.shareHint')}>
        <Icon name="share" /> {t('watch.share')}
      </button>
      {extra}
    </div>
  );
}

export function VideoMeta(props: { video: VideoDetails; subscribe?: ReactNode; extra?: ReactNode }) {
  return (
    <>
      <h1 className="watch-title" data-testid="watch-title">
        {props.video.title}
      </h1>
      <div className="watch-meta-row">
        <Owner video={props.video} action={props.subscribe} />
        <Actions video={props.video} extra={props.extra} />
      </div>
    </>
  );
}
