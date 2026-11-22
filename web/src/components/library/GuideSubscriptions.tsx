import { Link } from 'react-router-dom';
import { useT } from '../../app/context';
import { useLibrary } from '../../app/library';
import { Avatar } from '../Avatar';

export function GuideSubscriptions() {
  const t = useT();
  const subs = useLibrary().library?.subscriptions ?? [];
  return (
    <section className="guide-section" data-testid="guide-subscriptions">
      <Link to="/feed/channels" className="guide-title">
        {t('nav.subscriptions')} ›
      </Link>
      {subs.length === 0 && <p className="guide-footer">{t('nav.noSubscriptions')}</p>}
      {subs.slice(0, 12).map((c) => (
        <Link key={c.id} to={`/channel/${c.id}`} className="guide-entry">
          <Avatar src={c.avatar} name={c.name} size={24} />
          <span>{c.name}</span>
        </Link>
      ))}
    </section>
  );
}
