import { useT } from '../../app/context';
import { usePlayerSession } from '../../app/playerSession';
import type { PlayerModel } from '../../app/usePlayer';
import { AutoplaySwitch } from './AutoplaySwitch';
import { CtrlButton } from './CtrlButton';
import { Left } from './LeftControls';
import { Progress } from './Progress';
import { SettingsMenu } from './SettingsMenu';

type P = { m: PlayerModel };

function CaptionsButton({ m }: P) {
  const t = useT();
  const none = m.captions.tracks.length === 0;
  return (
    <CtrlButton
      icon="subtitles"
      label={t(none ? 'player.noCaptions' : 'player.captions')}
      onClick={m.captions.toggle}
      pressed={!!m.captions.choice}
      disabled={none}
      testId="cc"
    />
  );
}

function FullscreenButton({ m }: P) {
  const t = useT();
  const icon = m.full ? 'fullscreenExit' : 'fullscreen';
  return <CtrlButton icon={icon} label={t('player.fullscreen')} onClick={m.act.fullscreen} />;
}

function TheaterButton({ m }: P) {
  const t = useT();
  const { theater } = usePlayerSession();
  return (
    <CtrlButton
      icon="theater"
      label={t('player.theater')}
      onClick={m.act.theater}
      pressed={theater}
      extra="wide-only"
    />
  );
}

function ViewButtons({ m }: P) {
  const t = useT();
  return (
    <div className="ctrl-pill">
      <CtrlButton
        icon="miniplayer"
        label={t('player.miniplayer')}
        onClick={m.act.miniplayer}
        testId="miniplayer-button"
        extra="wide-only"
      />
      <TheaterButton m={m} />
      <FullscreenButton m={m} />
    </div>
  );
}

// YouTube's order: autoplay, CC, settings | miniplayer, theater, fullscreen. A narrow player keeps
// CC, settings and fullscreen only (player-extra.css).
function Right({ m }: P) {
  return (
    <div className="ctrl-group">
      <div className="ctrl-pill">
        <AutoplaySwitch />
        <CaptionsButton m={m} />
        <SettingsMenu m={m} />
      </div>
      <ViewButtons m={m} />
    </div>
  );
}

export function Controls({ m }: P) {
  return (
    <div className="controls">
      <Progress m={m} />
      <div className="ctrl-bar">
        <Left m={m} />
        <Right m={m} />
      </div>
    </div>
  );
}
