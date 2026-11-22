import type { ReactNode } from 'react';
import { useAsync } from '../app/useAsync';
import { Failure } from '../components/Failure';
import { TvCard, type TvItem } from './TvCard';

interface RowProps {
  id: string;
  title: string;
  items: TvItem[];
  /** the first card takes focus when the page opens */
  autofocus?: boolean;
  grid?: boolean;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="tv-row" data-testid={`tv-row-${id}`}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** A titled shelf of big cards: one row that scrolls sideways, or a wrapping grid. */
export function TvRow({ id, title, items, autofocus, grid }: RowProps) {
  return (
    <Section id={id} title={title}>
      <div className={grid ? 'tv-grid' : 'tv-row-cards'}>
        {items.map((item, i) => (
          <TvCard
            key={`${item.id}-${i}`}
            item={item}
            focusId={`${id}:${item.id}`}
            autofocus={autofocus && !i}
          />
        ))}
      </div>
    </Section>
  );
}

function Placeholder() {
  return (
    <div className="tv-row-cards" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="tv-card tv-card-loading" />
      ))}
    </div>
  );
}

/** A row whose cards load on their own; a failure shows its reason (and a retry) in place. */
export function AsyncRow(props: Omit<RowProps, 'items'> & { load: () => Promise<TvItem[]> }) {
  const result = useAsync(props.load, props.id);
  if (result.state === 'ready') return result.data.length ? <TvRow {...props} items={result.data} /> : null;
  return (
    <Section id={props.id} title={props.title}>
      {result.state === 'failed' ? <Failure reason={result.reason} retry={result.retry} /> : <Placeholder />}
    </Section>
  );
}
