import { useState, type FormEvent } from 'react';
import type { ChannelTab } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { tabsToShow, type ChannelView } from '../../lib/channel';
import type { TextKey } from '../../lib/i18n';
import { Icon } from '../Icon';

const labels: Record<ChannelTab, TextKey> = {
  home: 'channel.home',
  videos: 'channel.videos',
  shorts: 'channel.shorts',
  live: 'channel.live',
  podcasts: 'channel.podcasts',
  playlists: 'channel.playlists',
  posts: 'channel.posts',
};

function useSearchBox(query: string, onSearch: (q: string) => void) {
  const [open, setOpen] = useState(!!query);
  const [value, setValue] = useState(query);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value.trim()) onSearch(value.trim());
  };
  return { open, setOpen, value, setValue, submit };
}

function SearchInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useT();
  return (
    <input
      autoFocus
      value={value}
      placeholder={t('channel.search')}
      aria-label={t('channel.search')}
      onChange={(e) => onChange(e.target.value)}
      data-testid="channel-search-input"
    />
  );
}

// The magnifier at the end of the tabs: it opens a box that searches inside the channel.
function TabSearch({ query, onSearch }: { query: string; onSearch: (q: string) => void }) {
  const t = useT();
  const box = useSearchBox(query, onSearch);
  return (
    <form className={`channel-search${box.open ? ' open' : ''}`} role="search" onSubmit={box.submit}>
      <button
        type="button"
        className="icon-btn"
        aria-label={t('channel.search')}
        onClick={() => box.setOpen(true)}
      >
        <Icon name="search" />
      </button>
      {box.open && <SearchInput value={box.value} onChange={box.setValue} />}
    </form>
  );
}

interface Props {
  tabs?: ChannelTab[];
  active: ChannelView;
  searchable?: boolean;
  query: string;
  onPick: (t: ChannelTab) => void;
  onSearch: (q: string) => void;
}

export function ChannelTabs({ tabs, active, searchable, query, onPick, onSearch }: Props) {
  const t = useT();
  return (
    <nav className="channel-tabs" role="tablist">
      {tabsToShow(tabs).map((tab) => (
        <button
          key={tab}
          role="tab"
          aria-selected={tab === active}
          className={tab === active ? 'active' : ''}
          onClick={() => onPick(tab)}
        >
          {t(labels[tab])}
        </button>
      ))}
      {searchable && <TabSearch query={query} onSearch={onSearch} />}
    </nav>
  );
}
