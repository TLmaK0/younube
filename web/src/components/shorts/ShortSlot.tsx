import { useEffect } from 'react';
import type { FailureReason } from '../../lib/api';
import { useAsync } from '../../app/useAsync';
import { streamsOf } from '../../lib/endpoints';
import { skippable } from '../../lib/shortsNav';
import { Failure } from '../Failure';
import { ShortVideo } from './ShortVideo';

function ShortFailure(props: { reason: FailureReason; retry: () => void }) {
  return (
    <div className="short-video short-failure">
      <Failure {...props} />
    </div>
  );
}

export function ShortSlot({ id, onGone }: { id: string; onGone: () => void }) {
  const streams = useAsync(() => streamsOf(id), id);
  const gone = streams.state === 'failed' && skippable(streams.reason);
  useEffect(() => {
    if (gone) onGone();
  }, [gone, onGone]);
  if (streams.state === 'failed') return <ShortFailure reason={streams.reason} retry={streams.retry} />;
  if (streams.state === 'loading') return <div className="short-video player-loading" />;
  return <ShortVideo streams={streams.data} />;
}
