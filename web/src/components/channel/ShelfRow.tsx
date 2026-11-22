import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Shelf } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { rowEnds, rowScroll } from '../../lib/channel';
import { Icon } from '../Icon';
import { Glyph } from './Glyph';
import { RowCard } from './RowCard';

function useRow() {
  const ref = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState({ start: true, end: true });
  const measure = useCallback(() => {
    const el = ref.current;
    if (el) setEnds(rowEnds(el.scrollLeft, el.clientWidth, el.scrollWidth));
  }, []);
  useEffect(measure, [measure]);
  const go = (dir: 1 | -1) => {
    const el = ref.current;
    el?.scrollTo({ left: rowScroll(el.scrollLeft, el.clientWidth, el.scrollWidth, dir), behavior: 'smooth' });
  };
  return { ref, ends, measure, go };
}

function ShelfTitle({ shelf }: { shelf: Shelf }) {
  const t = useT();
  const list = shelf.playlist ? `&list=${shelf.playlist}` : '';
  return (
    <div className="shelf-head">
      <h2 className="shelf-title">
        {shelf.playlist ? <Link to={`/playlist?list=${shelf.playlist}`}>{shelf.title}</Link> : shelf.title}
      </h2>
      {shelf.playAll && (
        <Link to={`/watch?v=${shelf.playAll}${list}`} className="shelf-play-all" data-testid="shelf-play-all">
          <Icon name="play" />
          {t('channel.playAll')}
        </Link>
      )}
    </div>
  );
}

function Arrow({ dir, onClick }: { dir: 1 | -1; onClick: () => void }) {
  const t = useT();
  const next = dir === 1;
  return (
    <button
      className={`row-arrow ${next ? 'next' : 'prev'}`}
      aria-label={t(next ? 'channel.next' : 'channel.previous')}
      onClick={onClick}
      data-testid={next ? 'shelf-next' : 'shelf-prev'}
    >
      <Glyph name={next ? 'right' : 'left'} />
    </button>
  );
}

// A home shelf: its title (with "Reproducir todo" for a playlist) over a horizontal row of
// smaller cards that scrolls a page at a time with the ‹ › buttons.
export function ShelfRow({ shelf }: { shelf: Shelf }) {
  const { ref, ends, measure, go } = useRow();
  return (
    <section className="channel-shelf" data-testid="channel-shelf">
      <ShelfTitle shelf={shelf} />
      <div className="shelf-row-wrap">
        {!ends.start && <Arrow dir={-1} onClick={() => go(-1)} />}
        <div className="shelf-row" ref={ref} onScroll={measure} data-testid="shelf-row">
          {shelf.items.map((c, i) => (
            <RowCard key={`${c.id}-${i}`} card={c} />
          ))}
        </div>
        {!ends.end && <Arrow dir={1} onClick={() => go(1)} />}
      </div>
    </section>
  );
}
