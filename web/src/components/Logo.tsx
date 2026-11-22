import { Link } from 'react-router-dom';
import { useT } from '../app/context';

// Our own mark — a circle, not YouTube's rounded rectangle — and our own wordmark.
export function Logo() {
  const t = useT();
  return (
    <Link to="/" className="logo" aria-label={t('nav.home')}>
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
        <circle cx="16" cy="16" r="15" fill="var(--red)" />
        <path d="M12.5 9.5v13l11-6.5z" fill="#fff" />
      </svg>
      <span className="wordmark">{t('app.name')}</span>
    </Link>
  );
}
