import { useCallback, useEffect, useState, type WheelEvent } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useT } from '../app/context';
import { useAsync } from '../app/useAsync';
import { Failure } from '../components/Failure';
import { Icon } from '../components/Icon';
import { ShortActions } from '../components/shorts/ShortActions';
import { ShortSlot } from '../components/shorts/ShortSlot';
import { Comments } from '../components/watch/Comments';
import { shortsFeed } from '../lib/endpoints';
import { neighbour, stepFor } from '../lib/shortsNav';

type Go = (step: 1 | -1, replace?: boolean) => void;

function useKeys(go: Go) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const step = stepFor(e.key);
      if (!step) return;
      e.preventDefault();
      go(step);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);
}

function useShortsNav(ids: string[], id: string): Go {
  const navigate = useNavigate();
  const go = useCallback<Go>(
    (step, replace) => {
      const next = neighbour(ids, id, step);
      if (next) navigate(`/shorts/${next}`, { replace });
    },
    [ids, id, navigate],
  );
  useKeys(go);
  return go;
}

function Nav({ go }: { go: Go }) {
  const t = useT();
  return (
    <div className="short-nav">
      <button className="icon-btn" aria-label={t('shorts.previous')} onClick={() => go(-1)}>
        <Icon name="up" />
      </button>
      <button
        className="icon-btn"
        aria-label={t('shorts.next')}
        data-testid="short-next"
        onClick={() => go(1)}
      >
        <Icon name="down" />
      </button>
    </div>
  );
}

function CommentsPanel({ id }: { id: string }) {
  return (
    <aside className="short-comments">
      <Comments id={id} onSeek={() => undefined} />
    </aside>
  );
}

function Stage({ ids, id }: { ids: string[]; id: string }) {
  const go = useShortsNav(ids, id);
  const [comments, setComments] = useState(false);
  const skip = useCallback(() => go(1, true), [go]);
  const onWheel = (e: WheelEvent) => {
    const step = stepFor('', e.deltaY);
    if (step) go(step);
  };
  return (
    <div className="shorts-stage" onWheel={onWheel}>
      <div className="short-column">
        <ShortSlot key={id} id={id} onGone={skip} />
        <ShortActions id={id} onComments={() => setComments(!comments)} />
      </div>
      {comments && <CommentsPanel id={id} />}
      <Nav go={go} />
    </div>
  );
}

function Feed({ ids, id }: { ids: string[]; id?: string }) {
  if (!id) return ids[0] ? <Navigate to={`/shorts/${ids[0]}`} replace /> : null;
  return <Stage ids={ids.includes(id) ? ids : [id, ...ids]} id={id} />;
}

export function Shorts() {
  const { id } = useParams();
  const feed = useAsync(() => shortsFeed('feed'), 'shorts');
  if (feed.state === 'failed') return <Failure reason={feed.reason} retry={feed.retry} />;
  if (feed.state === 'loading') return <div className="spinner" />;
  return <Feed ids={feed.data.items.map((c) => c.id)} id={id} />;
}
