import { useSearchParams } from 'react-router-dom';
import type { Streams, VideoDetails } from '../../../../server/src/types';
import { playable } from '../../lib/tvPlayer';
import { useAsync, type Async } from '../../app/useAsync';
import { useRecordHistory } from '../../components/library/WatchActions';
import { streamsOf, videoOf } from '../../lib/endpoints';
import { PlayerFailure, TvPlayer } from '../TvPlayer';

// A stream with no picture (YouTube handed out audio only) is named, never a black screen.
function Player({ streams, details }: { streams: Streams; details: Async<VideoDetails> }) {
  if (!playable(streams)) return <PlayerFailure reason="unavailable" />;
  return <TvPlayer streams={streams} details={details} />;
}

function WatchView({ id }: { id: string }) {
  const streams = useAsync(() => streamsOf(id), id);
  const details = useAsync(() => videoOf(id), id);
  const video = details.state === 'ready' ? details.data : undefined;
  useRecordHistory(video);
  return (
    <div className="tv-watch" data-testid="tv-watch">
      {streams.state === 'ready' && <Player streams={streams.data} details={details} />}
      {streams.state === 'loading' && <div className="spinner" />}
      {streams.state === 'failed' && <PlayerFailure reason={streams.reason} retry={streams.retry} />}
    </div>
  );
}

// Back (Escape, Backspace, GoBack) leaves the player through the TV layout's own handler.
export function TvWatch() {
  const [params] = useSearchParams();
  const id = params.get('v') ?? '';
  return <WatchView key={id} id={id} />;
}
