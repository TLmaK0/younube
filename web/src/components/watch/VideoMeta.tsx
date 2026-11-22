import { Link } from 'react-router-dom';
import type { VideoDetails } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { Avatar } from '../Avatar';
import { Icon } from '../Icon';
import { copyLink } from './MoreActions';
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

function Actions({ video, like, extra }: { video: VideoDetails; like?: ReactNode; extra?: ReactNode }) {
  const t = useT();
  return (
    <div className="actions">
      {like}
      <button
        className="pill icon-pill"
        data-testid="share"
        onClick={() => copyLink(video.id)}
        aria-label={t('watch.share')}
        title={t('watch.shareHint')}
      >
        <Icon name="shareArrow" />
      </button>
      {extra}
    </div>
  );
}

export function VideoMeta(props: {
  video: VideoDetails;
  subscribe?: ReactNode;
  like?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <>
      <h1 className="watch-title" data-testid="watch-title">
        {props.video.title}
      </h1>
      <div className="watch-meta-row">
        <Owner video={props.video} action={props.subscribe} />
        <Actions video={props.video} like={props.like} extra={props.extra} />
      </div>
    </>
  );
}
