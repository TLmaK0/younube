import type { CSSProperties } from 'react';
import { useT } from '../../app/context';
import type { PlayerModel } from '../../app/usePlayer';
import { segmentAt } from '../../lib/chapters';
import { formatTime } from '../../lib/time';
import { Icon } from '../Icon';
import { CtrlButton } from './CtrlButton';

type P = { m: PlayerModel };

function VolumeSlider({ m, level }: P & { level: number }) {
  const t = useT();
  return (
    <input
      type="range"
      min={0}
      max={1}
      step={0.05}
      value={level}
      aria-label={t('player.volume')}
      data-testid="volume"
      style={{ '--level': `${level * 100}%` } as CSSProperties}
      onChange={(e) => m.act.setVolume(Number(e.target.value))}
    />
  );
}

// The mute button; hovering it opens the slider, as YouTube's volume pill.
function Volume({ m }: P) {
  const t = useT();
  const level = m.state.muted ? 0 : m.state.volume;
  const silent = level === 0;
  return (
    <div className="volume ctrl-pill">
      <CtrlButton
        icon={silent ? 'muted' : 'volume'}
        label={t(silent ? 'player.unmute' : 'player.mute')}
        onClick={m.act.mute}
        testId="mute"
      />
      <VolumeSlider m={m} level={level} />
    </div>
  );
}

// "0:11 / 3:33 • Intro ›", the clock pill with the current chapter, as on YouTube.
function TimeDisplay({ m }: P) {
  const { time, duration } = m.state;
  const chapter = m.segments.length > 1 ? segmentAt(m.segments, time)?.title : undefined;
  return (
    <div className="ctrl-pill time-display">
      <span className="clock">{`${formatTime(time)} / ${formatTime(duration)}`}</span>
      {chapter && (
        <span className="chapter-title" data-testid="chapter-title">
          <span className="chapter-dot">•</span>
          {chapter}
          <Icon name="chevron" size={20} />
        </span>
      )}
    </div>
  );
}

function playLook({ ended, playing }: PlayerModel['state']) {
  if (ended) return { icon: 'replay', label: 'player.replay' } as const;
  return playing
    ? ({ icon: 'pause', label: 'player.pause' } as const)
    : ({ icon: 'play', label: 'player.play' } as const);
}

export function Left({ m }: P) {
  const t = useT();
  const { icon, label } = playLook(m.state);
  return (
    <div className="ctrl-group">
      <div className="ctrl-pill">
        <CtrlButton icon={icon} label={t(label)} onClick={m.act.toggle} testId="play" />
        {m.act.next && <CtrlButton icon="next" label={t('player.next')} onClick={m.act.next} testId="next" />}
      </div>
      <Volume m={m} />
      <TimeDisplay m={m} />
    </div>
  );
}
