import { Link } from 'react-router-dom';
import type { Shelf } from '../../../../server/src/types';
import { Grid } from '../Grid';

export function Featured({ id }: { id: string }) {
  return (
    <Link to={`/watch?v=${id}`} className="featured">
      <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" referrerPolicy="no-referrer" />
    </Link>
  );
}

export function Shelves({ shelves }: { shelves: Shelf[] }) {
  return (
    <>
      {shelves.map((s, i) => (
        <section key={`${s.title}-${i}`} className="channel-shelf">
          <h2 className="shelf-title">{s.title}</h2>
          <Grid cards={s.items.slice(0, 8)} hideChannel shorts={s.items.every((c) => c.kind === 'short')} />
        </section>
      ))}
    </>
  );
}
