import { usePlayerSession } from '../../app/playerSession';
import { useAsync } from '../../app/useAsync';
import type { FailureReason } from '../../lib/api';
import { streamsOf, videoOf } from '../../lib/endpoints';
import { posterOf } from '../../lib/transcript';
import { Failure } from '../Failure';
import { Player } from './Player';

function PlayerFailure(props: { reason: FailureReason; retry: () => void }) {
  return (
    <div className="player player-failure">
      <Failure {...props} />
    </div>
  );
}

// YouTube shows the video's thumbnail until the first frame, also while the streams are on their way.
function Loading({ poster }: { poster: string }) {
  return (
    <div className="player player-loading" data-testid="player-loading">
      <img className="player-poster" src={poster} alt="" referrerPolicy="no-referrer" />
      <div className="spinner" />
    </div>
  );
}

function LoadedPlayer({ id, mini }: { id: string; mini: boolean }) {
  const streams = useAsync(() => streamsOf(id), id);
  const details = useAsync(() => videoOf(id), id);
  if (streams.state === 'failed') return <PlayerFailure reason={streams.reason} retry={streams.retry} />;
  const info = details.state === 'ready' ? details.data : undefined;
  if (streams.state === 'loading') return <Loading poster={posterOf(id, info?.thumbnail)} />;
  return <Player streams={streams.data} details={info} mini={mini} />;
}

// The one player of the app, rendered into the element the watch page or the miniplayer holds.
export function HostedPlayer({ mini }: { mini: boolean }) {
  const { current } = usePlayerSession();
  return current ? <LoadedPlayer key={current.id} id={current.id} mini={mini} /> : null;
}
