import { useState, type MouseEvent } from 'react';
import type { PlayerModel } from '../../app/usePlayer';
import { fillOf, segmentAt, type Segment } from '../../lib/chapters';
import { clamp } from '../../lib/time';
import { SeekPreview } from './SeekPreview';

const pct = (part: number, whole: number) => `${whole ? (part / whole) * 100 : 0}%`;

function Piece({ seg, m, hovered }: { seg: Segment; m: PlayerModel; hovered: boolean }) {
  const { time, buffered, duration } = m.state;
  return (
    <div
      className={`progress-segment${hovered ? ' hovered' : ''}`}
      style={{ width: pct(seg.end - seg.start, duration) }}
      data-testid="chapter-segment"
    >
      <div className="progress-buffered" style={{ width: `${fillOf(seg, buffered) * 100}%` }} />
      <div className="progress-played" style={{ width: `${fillOf(seg, time) * 100}%` }} />
    </div>
  );
}

// Hover position over the bar (for the preview) and click-to-seek.
function useBar(m: PlayerModel) {
  const { duration } = m.state;
  const [hover, setHover] = useState<{ x: number; width: number }>();
  const at = hover && clamp((hover.x / hover.width) * duration, 0, duration);
  const where = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - box.left, width: box.width };
  };
  return {
    hover,
    at,
    move: (e: MouseEvent<HTMLDivElement>) => setHover(where(e)),
    leave: () => setHover(undefined),
    click: (e: MouseEvent<HTMLDivElement>) => m.act.seek((where(e).x / where(e).width) * duration),
  };
}

const hoveredOf = (m: PlayerModel, at?: number) =>
  at === undefined || m.segments.length < 2 ? undefined : segmentAt(m.segments, at);

// The progress bar, cut into chapter segments, with YouTube's storyboard preview on hover.
export function Progress({ m }: { m: PlayerModel }) {
  const { time, duration } = m.state;
  const { hover, at, move, leave, click } = useBar(m);
  const hovered = hoveredOf(m, at);
  return (
    <div className="progress" onClick={click} onMouseMove={move} onMouseLeave={leave} data-testid="progress">
      <div className="progress-track">
        {m.segments.map((seg) => (
          <Piece key={seg.start} seg={seg} m={m} hovered={seg === hovered} />
        ))}
      </div>
      <div className="progress-scrubber" style={{ left: pct(time, duration) }} />
      {hover && at !== undefined && <SeekPreview m={m} at={at} x={hover.x} width={hover.width} />}
    </div>
  );
}
