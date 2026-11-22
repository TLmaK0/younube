import { Link } from 'react-router-dom';
import type { ShortCard } from '../../../server/src/types';
import { useT } from '../app/context';
import { Icon } from './Icon';

export function ShortTile({ short }: { short: ShortCard }) {
  return (
    <Link to={`/shorts/${short.id}`} className="short-tile" data-testid="short-tile">
      <img src={short.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />
      <h4>{short.title}</h4>
      {short.views && <p className="meta">{short.views}</p>}
    </Link>
  );
}

export function ShortsShelf({ shorts }: { shorts: ShortCard[] }) {
  const t = useT();
  return (
    <section className="shorts-shelf">
      <h2 className="shelf-title">
        <Icon name="shorts" /> {t('nav.shorts')}
      </h2>
      <div className="shorts-grid">
        {shorts.slice(0, 10).map((s) => (
          <ShortTile key={s.id} short={s} />
        ))}
      </div>
    </section>
  );
}
