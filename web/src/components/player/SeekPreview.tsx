import type { Storyboard } from '../../../../server/src/types';
import type { PlayerModel } from '../../app/usePlayer';
import { segmentAt } from '../../lib/chapters';
import { frameAt } from '../../lib/storyboard';
import { clamp, formatTime } from '../../lib/time';

const SHOWN = 240;

function Thumbnail({ board, at }: { board: Storyboard; at: number }) {
  const frame = frameAt(board, at);
  const scale = SHOWN / board.width;
  return (
    <div
      className="seek-thumb"
      style={{
        width: SHOWN,
        height: board.height * scale,
        backgroundImage: `url("${frame.sheet}")`,
        backgroundPosition: `-${frame.x * scale}px -${frame.y * scale}px`,
        backgroundSize: `${board.cols * SHOWN}px auto`,
      }}
    />
  );
}

// The box over the bar while hovering: storyboard frame, chapter title and the time, as YouTube.
export function SeekPreview({ m, at, x, width }: { m: PlayerModel; at: number; x: number; width: number }) {
  const left = clamp(x, SHOWN / 2, Math.max(SHOWN / 2, width - SHOWN / 2));
  const chapter = m.segments.length > 1 ? segmentAt(m.segments, at)?.title : undefined;
  return (
    <div className="seek-preview" style={{ left }} data-testid="seek-preview">
      {m.storyboard && <Thumbnail board={m.storyboard} at={at} />}
      {chapter && <div className="seek-chapter">{chapter}</div>}
      <div className="seek-time">{formatTime(at)}</div>
    </div>
  );
}
