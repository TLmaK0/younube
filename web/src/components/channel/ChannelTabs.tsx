import type { ChannelTab } from '../../../../server/src/types';
import { useT } from '../../app/context';
import type { TextKey } from '../../lib/i18n';

const labels: [ChannelTab, TextKey][] = [
  ['home', 'channel.home'],
  ['videos', 'channel.videos'],
  ['shorts', 'channel.shorts'],
  ['live', 'channel.live'],
  ['playlists', 'channel.playlists'],
];

export function ChannelTabs({ active, onPick }: { active: ChannelTab; onPick: (t: ChannelTab) => void }) {
  const t = useT();
  return (
    <nav className="channel-tabs" role="tablist">
      {labels.map(([tab, label]) => (
        <button
          key={tab}
          role="tab"
          aria-selected={tab === active}
          className={tab === active ? 'active' : ''}
          onClick={() => onPick(tab)}
        >
          {t(label)}
        </button>
      ))}
    </nav>
  );
}
