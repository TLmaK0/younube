import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { Comment } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { usePaged } from '../../app/usePaged';
import { commentsFirst, commentsMore } from '../../lib/endpoints';
import { Avatar } from '../Avatar';
import { Icon } from '../Icon';
import { PagedList } from '../PagedList';
import { RichText } from '../RichText';

function Author({ c }: { c: Comment }) {
  if (!c.authorId) return <>{c.author}</>;
  return (
    <Link to={`/channel/${c.authorId}`} className={c.byOwner ? 'owner-badge' : ''}>
      {c.author}
    </Link>
  );
}

function Tools({ c }: { c: Comment }) {
  const t = useT();
  const replies = c.replies ? ` · ${t('watch.replies', { n: c.replies })}` : '';
  return (
    <p className="comment-tools meta">
      <Icon name="like" size={16} /> {c.likes} {c.hearted && '❤'} {replies}
    </p>
  );
}

function CommentItem({ c, onSeek }: { c: Comment; onSeek: (s: number) => void }) {
  const t = useT();
  return (
    <div className="comment" data-testid="comment">
      <Avatar src={c.avatar} name={c.author.replace('@', '')} size={40} />
      <div className="comment-body">
        {c.pinned && <p className="meta">{t('watch.pinned')}</p>}
        <p className="comment-head">
          <Author c={c} /> <span className="meta">{c.published}</span>
        </p>
        <p className="comment-text">
          <RichText text={c.text} onSeek={onSeek} />
        </p>
        <Tools c={c} />
      </div>
    </div>
  );
}

export function Comments({ id, onSeek }: { id: string; onSeek: (s: number) => void }) {
  const t = useT();
  const first = useCallback(() => commentsFirst(id), [id]);
  const next = useCallback((cont: string) => commentsMore(id, cont), [id]);
  const paged = usePaged<Comment>(first, next, id);
  return (
    <section className="comments">
      <h2 className="comments-title">
        <Icon name="comment" /> {t('watch.comments')}
      </h2>
      <PagedList paged={paged} empty={t('watch.noComments')}>
        {paged.items.map((c) => (
          <CommentItem key={c.id} c={c} onSeek={onSeek} />
        ))}
      </PagedList>
    </section>
  );
}
