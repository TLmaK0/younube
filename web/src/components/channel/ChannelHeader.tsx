import type { ReactNode } from 'react';
import type { ChannelHeader as Header } from '../../../../server/src/types';
import { Avatar } from '../Avatar';

function Info({ header, action }: { header: Header; action?: ReactNode }) {
  return (
    <div className="channel-info">
      <h1 data-testid="channel-name">{header.name}</h1>
      <p className="meta">{[header.handle, header.subscribers, header.videos].filter(Boolean).join(' • ')}</p>
      {header.description && <p className="meta channel-description">{header.description}</p>}
      {action}
    </div>
  );
}

export function ChannelHeader({ header, action }: { header: Header; action?: ReactNode }) {
  return (
    <header className="channel-header">
      {header.banner && (
        <img className="channel-banner" src={header.banner} alt="" referrerPolicy="no-referrer" />
      )}
      <div className="channel-head">
        <Avatar src={header.avatar} name={header.name} size={160} />
        <Info header={header} action={action} />
      </div>
    </header>
  );
}
