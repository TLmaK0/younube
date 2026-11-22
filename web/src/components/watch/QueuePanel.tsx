import { Link } from 'react-router-dom';
import type { VideoCard } from '../../../../server/src/types';
import type { Queue } from '../../app/useQueue';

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

export function QueuePanel({ queue, current }: { queue: Queue; current: string }) {
  const index = queue.videos.findIndex((v) => v.id === current);
  return (
    <section className="queue" data-testid="queue">
      <header>
        <h2>{queue.title}</h2>
        <p className="meta">{`${index + 1} / ${queue.videos.length}`}</p>
      </header>
      <ol>
        {queue.videos.map((v, i) => (
          <QueueItem key={v.id} v={v} i={i} list={queue.id} current={v.id === current} />
        ))}
      </ol>
    </section>
  );
}
