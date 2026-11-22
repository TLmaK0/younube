import { usePlayer, type PlayerInput, type PlayerModel } from '../../app/usePlayer';
import { Failure } from '../Failure';
import { CaptionWindow } from './CaptionWindow';
import { Controls } from './Controls';
import { EndScreen } from './EndScreen';
import { MiniControls } from './MiniControls';

const classes = (m: PlayerModel) =>
  ['player', m.state.playing ? 'playing' : 'paused', m.mini && 'mini', m.endScreen && 'ended']
    .filter(Boolean)
    .join(' ');

export function Player(props: PlayerInput) {
  const m = usePlayer(props);
  if (m.hls.fatal)
    return (
      <div className="player player-failure">
        <Failure reason="playback" />
      </div>
    );
  return (
    <div className={classes(m)} ref={m.box} data-testid="player">
      <video ref={m.video} autoPlay playsInline onClick={m.act.toggle} />
      <CaptionWindow captions={m.captions} />
      {m.endScreen && !m.mini && <EndScreen m={m} />}
      {m.mini ? <MiniControls m={m} /> : <Controls m={m} />}
    </div>
  );
}
