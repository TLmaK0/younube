import { Link } from 'react-router-dom';
import type { ChannelRef } from '../../../server/src/types';
import { Icon } from './Icon';

export function ChannelName({ channel }: { channel: ChannelRef }) {
  return (
    <Link to={`/channel/${channel.id}`} className="channel-name" onClick={(e) => e.stopPropagation()}>
      {channel.name}
      {channel.verified && <Icon name="verified" size={14} />}
    </Link>
  );
}
