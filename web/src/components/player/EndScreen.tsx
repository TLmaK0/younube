import type { VideoCard } from '../../../../server/src/types';
import type { PlayerModel } from '../../app/usePlayer';

function EndCard({ video, go }: { video: VideoCard; go: () => void }) {
  return (
    <button className="end-card" onClick={go} data-testid="end-card">
      <img src={video.thumbnail} alt="" referrerPolicy="no-referrer" />
      <span className="end-card-text">
        <span className="end-card-title">{video.title}</span>
        <span className="end-card-meta">
          {[video.channel?.name, video.views].filter(Boolean).join(' • ')}
        </span>
      </span>
      {video.duration && <span className="badge">{video.duration}</span>}
    </button>
  );
}

// When a video ends with autoplay off: a grid of related videos over the player, as YouTube.
export function EndScreen({ m }: { m: PlayerModel }) {
  return (
    <div className="end-screen" data-testid="end-screen">
      {m.related.slice(0, 8).map((v) => (
        <EndCard key={v.id} video={v} go={() => m.nav.go({ id: v.id })} />
      ))}
    </div>
  );
}
