import type { MouseEvent } from 'react';
import type { VideoState } from '../../app/useVideoState';

const pct = (part: number, whole: number) => `${whole ? (part / whole) * 100 : 0}%`;

export function Progress({ state, seek }: { state: VideoState; seek: (t: number) => void }) {
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    seek(((e.clientX - box.left) / box.width) * state.duration);
  };
  return (
    <div className="progress" onClick={onClick} data-testid="progress">
      <div className="progress-track">
        <div className="progress-buffered" style={{ width: pct(state.buffered, state.duration) }} />
        <div className="progress-played" style={{ width: pct(state.time, state.duration) }} />
      </div>
      <div className="progress-scrubber" style={{ left: pct(state.time, state.duration) }} />
    </div>
  );
}
