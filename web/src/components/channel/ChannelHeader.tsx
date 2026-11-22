import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { ChannelHeader as Header } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { linksLine } from '../../lib/channel';
import { Avatar } from '../Avatar';
import { Icon } from '../Icon';
import { AboutDialog } from './AboutDialog';
import { Glyph } from './Glyph';

// The avatar; while the channel streams it links to the live video under a red DIRECTO badge.
function HeadAvatar({ header }: { header: Header }) {
  const t = useT();
  const avatar = <Avatar src={header.avatar} name={header.name} size={160} />;
  if (!header.liveVideo) return <div className="channel-avatar">{avatar}</div>;
  return (
    <Link to={`/watch?v=${header.liveVideo}`} className="channel-avatar live" data-testid="channel-live">
      {avatar}
      <span className="channel-live-badge">{t('channel.liveBadge')}</span>
    </Link>
  );
}

function Title({ header }: { header: Header }) {
  const t = useT();
  return (
    <h1 data-testid="channel-name">
      {header.name}
      {header.verified && (
        <span
          className="channel-verified"
          role="img"
          aria-label={t('channel.verified')}
          data-testid="channel-verified"
        >
          <Icon name="verified" />
        </span>
      )}
    </h1>
  );
}

function Description({ header, onMore }: { header: Header; onMore?: () => void }) {
  const t = useT();
  if (!header.description) return null;
  return (
    <button
      className="channel-description"
      onClick={onMore}
      disabled={!onMore}
      data-testid="channel-description"
    >
      <span className="channel-description-text">{header.description}</span>
      {onMore && <span className="channel-more">{t('channel.more')}</span>}
    </button>
  );
}

function LinksLine({ header, onMore }: { header: Header; onMore: () => void }) {
  const t = useT();
  const line = linksLine(header.about);
  if (!line) return null;
  return (
    <p className="channel-links">
      <a href={line.url} target="_blank" rel="noreferrer noopener" className="link">
        <Glyph name="link" size={16} />
        {line.label}
      </a>
      {line.more > 0 && (
        <button className="channel-more" onClick={onMore} data-testid="channel-more-links">
          {line.more === 1 ? t('channel.moreLink') : t('channel.moreLinks', { n: line.more })}
        </button>
      )}
    </p>
  );
}

function Info({ header, action, onMore }: { header: Header; action?: ReactNode; onMore: () => void }) {
  const about = header.about;
  return (
    <div className="channel-info">
      <Title header={header} />
      <p className="meta">
        <span className="channel-handle">{header.handle}</span>
        {[header.handle && '', header.subscribers, header.videos].filter((x) => x !== undefined).join(' • ')}
      </p>
      <Description header={header} onMore={about && onMore} />
      <LinksLine header={header} onMore={onMore} />
      {action}
    </div>
  );
}

export function ChannelHeader({ header, action }: { header: Header; action?: ReactNode }) {
  const [about, setAbout] = useState(false);
  return (
    <header className="channel-header">
      {header.banner && (
        <img className="channel-banner" src={header.banner} alt="" referrerPolicy="no-referrer" />
      )}
      <div className="channel-head">
        <HeadAvatar header={header} />
        <Info header={header} action={action} onMore={() => setAbout(true)} />
      </div>
      {about && header.about && (
        <AboutDialog name={header.name} about={header.about} onClose={() => setAbout(false)} />
      )}
    </header>
  );
}
