import { Link } from 'react-router-dom';
import type { VideoDetails } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { Avatar } from '../Avatar';
import { Icon } from '../Icon';
import { cardOf } from '../../lib/library';
import { ShareDialog } from '../cards/ShareDialog';
import { useState, type ReactNode } from 'react';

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

// youtube.com's share arrow opens the share dialog (#29's, with its copy fallback).
function Share({ video }: { video: VideoDetails }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="pill icon-pill"
        data-testid="share"
        onClick={() => setOpen(true)}
        aria-label={t('watch.share')}
        title={t('watch.share')}
      >
        <Icon name="shareArrow" />
      </button>
      {open && <ShareDialog video={cardOf(video)} close={() => setOpen(false)} />}
    </>
  );
}

function Actions({ video, like, extra }: { video: VideoDetails; like?: ReactNode; extra?: ReactNode }) {
  return (
    <div className="actions">
      {like}
      <Share video={video} />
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
