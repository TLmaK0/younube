import { useCallback, useState } from 'react';
import type { Comment, CommentSort as Sort } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { usePaged } from '../../app/usePaged';
import { commentsFirst, commentsMore } from '../../lib/endpoints';
import { PagedList } from '../PagedList';
import { CommentItem } from './CommentItem';
import { CommentSort } from './CommentSort';

function useComments(id: string, sort: Sort) {
  const [total, setTotal] = useState<string>();
  const first = useCallback(() => {
    setTotal(undefined);
    return commentsFirst(id, sort).then((p) => (setTotal(p.total), p));
  }, [id, sort]);
  const next = useCallback((cont: string) => commentsMore(id, cont), [id]);
  return { total, paged: usePaged<Comment>(first, next, `${id}:${sort}`) };
}

function Header({ total, sort, onSort }: { total?: string; sort: Sort; onSort: (s: Sort) => void }) {
  const t = useT();
  return (
    <header className="comments-header">
      <h2 className="comments-title" data-testid="comments-total">
        {total ?? t('watch.comments')}
      </h2>
      <CommentSort sort={sort} onSort={onSort} />
    </header>
  );
}

// youtube.com's comments: "2.462.479 comentarios" + "Ordenar por", then the threads.
export function Comments({ id, onSeek }: { id: string; onSeek: (s: number) => void }) {
  const t = useT();
  const [sort, setSort] = useState<Sort>('top');
  const { total, paged } = useComments(id, sort);
  return (
    <section className="comments" data-sort={sort}>
      <Header total={total} sort={sort} onSort={setSort} />
      <PagedList paged={paged} empty={t('watch.noComments')}>
        {paged.items.map((c) => (
          <CommentItem key={c.id} c={c} onSeek={onSeek} />
        ))}
      </PagedList>
    </section>
  );
}
