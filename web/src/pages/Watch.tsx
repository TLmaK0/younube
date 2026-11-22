import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAsync } from '../app/useAsync';
import { Failure } from '../components/Failure';
import { Player } from '../components/player/Player';
import { streamsOf } from '../lib/endpoints';

function PlayerSlot({ id, onTheater }: { id: string; onTheater: () => void }) {
  const streams = useAsync(() => streamsOf(id), id);
  if (streams.state === 'failed') return <Failure reason={streams.reason} retry={streams.retry} />;
  if (streams.state === 'loading') return <div className="player player-loading" />;
  return <Player streams={streams.data} onTheater={onTheater} />;
}

export function Watch() {
  const id = useSearchParams()[0].get('v') ?? '';
  const [theater, setTheater] = useState(false);
  const toggleTheater = useCallback(() => setTheater((t) => !t), []);
  return (
    <div className={`watch${theater ? ' theater' : ''}`}>
      <div className="watch-primary">
        <PlayerSlot id={id} onTheater={toggleTheater} />
      </div>
    </div>
  );
}
