import { usePlayerSession } from '../../app/playerSession';
import { useAsync } from '../../app/useAsync';
import type { FailureReason } from '../../lib/api';
import { streamsOf, videoOf } from '../../lib/endpoints';
import { Failure } from '../Failure';
import { Player } from './Player';

function PlayerFailure(props: { reason: FailureReason; retry: () => void }) {
  return (
    <div className="player player-failure">
      <Failure {...props} />
    </div>
  );
}

function LoadedPlayer({ id, mini }: { id: string; mini: boolean }) {
  const streams = useAsync(() => streamsOf(id), id);
  const details = useAsync(() => videoOf(id), id);
  if (streams.state === 'failed') return <PlayerFailure reason={streams.reason} retry={streams.retry} />;
  if (streams.state === 'loading') return <div className="player player-loading" />;
  const info = details.state === 'ready' ? details.data : undefined;
  return <Player streams={streams.data} details={info} mini={mini} />;
}

// The one player of the app, rendered into the element the watch page or the miniplayer holds.
export function HostedPlayer({ mini }: { mini: boolean }) {
  const { current } = usePlayerSession();
  return current ? <LoadedPlayer key={current.id} id={current.id} mini={mini} /> : null;
}
