import { usePlayerSession } from '../../app/playerSession';
import { useAsync } from '../../app/useAsync';
import { videoOf } from '../../lib/endpoints';

function MiniMeta({ id }: { id: string }) {
  const video = useAsync(() => videoOf(id), id);
  if (video.state !== 'ready') return <div className="mini-meta" />;
  return (
    <div className="mini-meta">
      <span className="mini-title">{video.data.title}</span>
      <span className="mini-channel">{video.data.channel.name}</span>
    </div>
  );
}

// Always mounted, shown only off the watch page: its dock is also where the player waits while
// it moves between pages, so the <video> never leaves the document.
export function Miniplayer({ open, park }: { open: boolean; park: (el: HTMLElement | null) => void }) {
  const { current } = usePlayerSession();
  return (
    <div className={`miniplayer${open ? ' open' : ''}`} data-testid="miniplayer" aria-hidden={!open}>
      <div className="miniplayer-dock" ref={park} />
      {open && current && <MiniMeta id={current.id} />}
    </div>
  );
}
