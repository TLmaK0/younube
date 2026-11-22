import { Link } from 'react-router-dom';
import type { VideoCard } from '../../../../server/src/types';
import { useT } from '../../app/context';
import type { Queue } from '../../app/useQueue';
import { Icon } from '../Icon';

function QueueItem({ v, i, list, current }: { v: VideoCard; i: number; list: string; current: boolean }) {
  return (
    <li className={current ? 'current' : ''}>
      <Link to={`/watch?v=${v.id}&list=${list}`}>
        <span className="queue-index">{current ? '▶' : i + 1}</span>
        <img src={v.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
        <span className="queue-title">{v.title}</span>
      </Link>
    </li>
  );
}

function ClearQueue({ clear }: { clear: () => void }) {
  const t = useT();
  return (
    <button
      className="icon-btn queue-clear"
      aria-label={t('queue.clear')}
      title={t('queue.clear')}
      onClick={clear}
    >
      <Icon name="close" />
    </button>
  );
}

export function QueuePanel({ queue, current }: { queue: Queue; current: string }) {
  const index = queue.videos.findIndex((v) => v.id === current);
  return (
    <section className="queue" data-testid="queue">
      <header>
        <h2>{queue.title}</h2>
        <p className="meta">{`${index + 1} / ${queue.videos.length}`}</p>
        {queue.clear && <ClearQueue clear={queue.clear} />}
      </header>
      <ol>
        {queue.videos.map((v, i) => (
          <QueueItem key={v.id} v={v} i={i} list={queue.id} current={v.id === current} />
        ))}
      </ol>
    </section>
  );
}
