import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Comment } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { useOverflow } from '../../app/useOverflow';
import { Avatar } from '../Avatar';
import { Icon } from '../Icon';
import { RichText } from '../RichText';
import { Replies } from './Replies';

type Seek = (s: number) => void;

function Author({ c }: { c: Comment }) {
  const name = c.byOwner ? 'comment-author owner-badge' : 'comment-author';
  if (!c.authorId) return <span className={name}>{c.author}</span>;
  return (
    <Link to={`/channel/${c.authorId}`} className={name}>
      {c.author}
    </Link>
  );
}

// Four lines, then "Leer más" — only when the text really is longer.
function CommentText({ text, onSeek }: { text: string; onSeek: Seek }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  const overflows = useOverflow(ref, text);
  return (
    <>
      <p ref={ref} className={`comment-text${open ? ' open' : ''}`}>
        <RichText text={text} onSeek={onSeek} />
      </p>
      {(overflows || open) && (
        <button className="read-more" data-testid="read-more" onClick={() => setOpen(!open)}>
          {t(open ? 'watch.less' : 'watch.readMore')}
        </button>
      )}
    </>
  );
}

// Likes are YouTube's count; voting and replying need a Google account, which is out of scope.
function Toolbar({ c }: { c: Comment }) {
  const t = useT();
  return (
    <div className="comment-tools">
      <span className="tool-icon" title={t('watch.like')}>
        <Icon name="likeOutline" size={20} />
      </span>
      <span className="meta">{c.likes}</span>
      <span className="tool-icon" title={t('watch.dislike')}>
        <Icon name="dislikeOutline" size={20} />
      </span>
      {c.hearted && <span className="heart">❤</span>}
      <button className="reply-button" disabled title={t('watch.respondOff')}>
        {t('watch.respond')}
      </button>
    </div>
  );
}

function ThreadReplies({ c, onSeek }: { c: Comment; onSeek: Seek }) {
  if (!c.replies || !c.repliesToken) return null;
  return <Replies token={c.repliesToken} count={c.replies} onSeek={onSeek} />;
}

const looks = {
  thread: { className: 'comment', testId: 'comment', avatar: 40 },
  reply: { className: 'comment reply', testId: 'reply', avatar: 24 },
};

export function CommentItem({ c, onSeek, reply }: { c: Comment; onSeek: Seek; reply?: boolean }) {
  const t = useT();
  const look = looks[reply ? 'reply' : 'thread'];
  return (
    <div className={look.className} data-testid={look.testId}>
      <Avatar src={c.avatar} name={c.author.replace('@', '')} size={look.avatar} />
      <div className="comment-body">
        {c.pinned && <p className="meta pinned">{t('watch.pinned')}</p>}
        <p className="comment-head">
          <Author c={c} /> <span className="meta">{c.published}</span>
        </p>
        <CommentText text={c.text} onSeek={onSeek} />
        <Toolbar c={c} />
        <ThreadReplies c={c} onSeek={onSeek} />
      </div>
    </div>
  );
}
