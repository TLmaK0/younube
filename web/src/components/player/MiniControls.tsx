import { useT } from '../../app/context';
import type { PlayerModel } from '../../app/usePlayer';
import { CtrlButton } from './CtrlButton';

type P = { m: PlayerModel };

function MiniCenter({ m }: P) {
  const t = useT();
  const { playing } = m.state;
  return (
    <div className="mini-center">
      <CtrlButton
        icon={playing ? 'pause' : 'play'}
        label={t(playing ? 'player.pause' : 'player.play')}
        onClick={m.act.toggle}
        testId="play"
      />
      {m.act.next && <CtrlButton icon="next" label={t('player.next')} onClick={m.act.next} />}
    </div>
  );
}

// The miniplayer's overlay: expand and close on top, play and next in the middle, a thin bar.
export function MiniControls({ m }: P) {
  const t = useT();
  const { time, duration } = m.state;
  return (
    <div className="mini-controls">
      <div className="mini-top">
        <CtrlButton icon="openFull" label={t('player.expand')} onClick={m.nav.expand} testId="mini-expand" />
        <CtrlButton icon="close" label={t('player.close')} onClick={m.nav.close} testId="mini-close" />
      </div>
      <MiniCenter m={m} />
      <div className="mini-progress">
        <div className="progress-played" style={{ width: `${duration ? (time / duration) * 100 : 0}%` }} />
      </div>
    </div>
  );
}
