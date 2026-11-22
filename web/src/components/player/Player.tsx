import { usePlayer, type PlayerInput, type PlayerModel } from '../../app/usePlayer';
import { posterOf } from '../../lib/transcript';
import { Failure } from '../Failure';
import { CaptionWindow } from './CaptionWindow';
import { Controls } from './Controls';
import { EndScreen } from './EndScreen';
import { MiniControls } from './MiniControls';

const classes = (m: PlayerModel) =>
  ['player', m.state.playing ? 'playing' : 'paused', m.mini && 'mini', m.endScreen && 'ended']
    .filter(Boolean)
    .join(' ');

// The thumbnail stays as poster until the first frame, as on YouTube.
function Video({ m, input }: { m: PlayerModel; input: PlayerInput }) {
  const poster = posterOf(input.streams.id, input.details?.thumbnail);
  return <video ref={m.video} poster={poster} autoPlay playsInline onClick={m.act.toggle} />;
}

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
      <Video m={m} input={props} />
      <CaptionWindow captions={m.captions} />
      {m.endScreen && !m.mini && <EndScreen m={m} />}
      {m.mini ? <MiniControls m={m} /> : <Controls m={m} />}
    </div>
  );
}
