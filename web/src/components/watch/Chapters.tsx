import type { Chapter } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { formatTime } from '../../lib/time';

// The expanded description's "Capítulos": a row of chapter cards that seek the player.
export function Chapters({ chapters, onSeek }: { chapters: Chapter[]; onSeek: (s: number) => void }) {
  const t = useT();
  return (
    <section className="chapters" data-testid="chapters">
      <h3>{t('watch.chapters')}</h3>
      <div className="chapter-row">
        {chapters.map((c) => (
          <button key={c.start} className="chapter" onClick={(e) => (e.stopPropagation(), onSeek(c.start))}>
            {c.thumbnail && <img src={c.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />}
            <span className="chapter-title">{c.title}</span>
            <span className="chapter-time">{formatTime(c.start)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
