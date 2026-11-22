import { useT } from '../../app/context';
import type { HlsControl } from '../../app/useHls';
import type { VideoState } from '../../app/useVideoState';
import { formatTime } from '../../lib/time';
import { CtrlButton } from './CtrlButton';
import { Progress } from './Progress';
import { SettingsMenu } from './SettingsMenu';

export interface ControlActions {
  toggle: () => void;
  seek: (t: number) => void;
  mute: () => void;
  setVolume: (v: number) => void;
  setRate: (r: number) => void;
  fullscreen: () => void;
  theater: () => void;
  next?: () => void;
}

interface Props {
  state: VideoState;
  act: ControlActions;
  hls: HlsControl;
  full: boolean;
}

function Volume({ state, act }: Pick<Props, 'state' | 'act'>) {
  const t = useT();
  const level = state.muted ? 0 : state.volume;
  return (
    <div className="volume">
      <CtrlButton icon={level === 0 ? 'muted' : 'volume'} label={t('player.mute')} onClick={act.mute} />
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={level}
        aria-label={t('player.volume')}
        onChange={(e) => act.setVolume(Number(e.target.value))}
      />
    </div>
  );
}

function Left({ state, act }: Pick<Props, 'state' | 'act'>) {
  const t = useT();
  return (
    <div className="ctrl-group">
      <CtrlButton
        icon={state.playing ? 'pause' : 'play'}
        label={t(state.playing ? 'player.pause' : 'player.play')}
        onClick={act.toggle}
        testId="play"
      />
      {act.next && <CtrlButton icon="next" label={t('player.next')} onClick={act.next} />}
      <Volume state={state} act={act} />
      <span className="clock">{`${formatTime(state.time)} / ${formatTime(state.duration)}`}</span>
    </div>
  );
}

function Right({ state, act, hls, full }: Props) {
  const t = useT();
  return (
    <div className="ctrl-group">
      <SettingsMenu hls={hls} rate={state.rate} setRate={act.setRate} />
      <CtrlButton icon="theater" label={t('player.theater')} onClick={act.theater} />
      <CtrlButton
        icon={full ? 'fullscreenExit' : 'fullscreen'}
        label={t('player.fullscreen')}
        onClick={act.fullscreen}
      />
    </div>
  );
}

export function Controls(props: Props) {
  return (
    <div className="controls">
      <Progress state={props.state} seek={props.act.seek} />
      <div className="ctrl-bar">
        <Left state={props.state} act={props.act} />
        <Right {...props} />
      </div>
    </div>
  );
}
