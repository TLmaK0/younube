import { useCallback, useState } from 'react';
import type { Comment } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { usePaged, type Paged } from '../../app/usePaged';
import { repliesOf } from '../../lib/endpoints';
import { repliesKey } from '../../lib/watch';
import { Failure } from '../Failure';
import { Icon } from '../Icon';
import { CommentItem } from './CommentItem';

function Footer({ paged }: { paged: Paged<Comment> }) {
  const t = useT();
  if (paged.failure) return <Failure reason={paged.failure} retry={paged.more} />;
  if (paged.loading) return <div className="spinner small" aria-busy="true" />;
  if (paged.done) return null;
  return (
    <button className="replies-toggle" data-testid="more-replies" onClick={paged.more}>
      <Icon name="subdirectory" size={20} /> {t('watch.moreReplies')}
    </button>
  );
}

function ReplyList({ token, onSeek }: { token: string; onSeek: (s: number) => void }) {
  const first = useCallback(() => repliesOf(token), [token]);
  const paged = usePaged<Comment>(first, repliesOf, token);
  return (
    <div className="reply-list">
      {paged.items.map((r) => (
        <CommentItem key={r.id} c={r} onSeek={onSeek} reply />
      ))}
      <Footer paged={paged} />
    </div>
  );
}

// youtube.com's "663 respuestas ⌄": opens the thread's replies in place, page by page.
export function Replies(props: { token: string; count: string; onSeek: (s: number) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <div className="replies">
      <button
        className="replies-toggle"
        data-testid="replies-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {t(repliesKey(props.count), { n: props.count })} <Icon name={open ? 'up' : 'down'} size={20} />
      </button>
      {open && <ReplyList token={props.token} onSeek={props.onSeek} />}
    </div>
  );
}
