import { useState } from 'react';
import { useT } from '../../app/context';
import type { PlayerModel } from '../../app/usePlayer';
import { CtrlButton } from './CtrlButton';
import { Entry } from './MenuParts';
import { labelOf, subPanels, useChoices, type Panel, type Sub } from './SettingsPanels';

function CaptionsEntry({ m, setPanel }: Sub) {
  const t = useT();
  const { captionValue } = useChoices(m);
  if (m.captions.tracks.length === 0) return null;
  return (
    <Entry
      icon="subtitles"
      label={t('player.captionsMenu')}
      value={captionValue}
      onClick={() => setPanel('captions')}
      testId="captions-entry"
    />
  );
}

function QualityEntry({ m, setPanel }: Sub) {
  const t = useT();
  const { qualities } = useChoices(m);
  const value = labelOf(qualities, m.hls.level);
  return (
    <Entry
      icon="tune"
      label={t('player.quality')}
      value={value}
      onClick={() => setPanel('quality')}
      testId="quality-entry"
    />
  );
}

function PipEntry({ m, done }: Sub) {
  const t = useT();
  if (!document.pictureInPictureEnabled) return null;
  return <Entry icon="pip" label={t('player.pip')} onClick={() => (m.act.pip(), done())} />;
}

// YouTube's main settings panel: Subtitles, Playback speed, Quality (+ picture-in-picture).
function MainPanel(props: Sub) {
  const t = useT();
  const { rates } = useChoices(props.m);
  const rate = labelOf(rates, props.m.state.rate);
  return (
    <ul className="menu-list">
      <CaptionsEntry {...props} />
      <Entry icon="speed" label={t('player.speed')} value={rate} onClick={() => props.setPanel('speed')} />
      <QualityEntry {...props} />
      <PipEntry {...props} />
    </ul>
  );
}

const panels = { main: MainPanel, ...subPanels };

function Panels({
  panel,
  m,
  setPanel,
}: {
  panel: Panel;
  m: PlayerModel;
  setPanel: (p: Panel | null) => void;
}) {
  const Shown = panels[panel];
  return <Shown m={m} setPanel={setPanel} done={() => setPanel(null)} back={() => setPanel('main')} />;
}

function SettingsButton({ open, toggle }: { open: boolean; toggle: () => void }) {
  const t = useT();
  return (
    <CtrlButton
      icon="settings"
      label={t('player.settings')}
      testId="settings"
      pressed={open}
      onClick={toggle}
    />
  );
}

export function SettingsMenu({ m }: { m: PlayerModel }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  return (
    <div className="settings">
      <SettingsButton open={!!panel} toggle={() => setPanel(panel ? null : 'main')} />
      {panel && (
        <div className="settings-menu">
          <Panels m={m} setPanel={setPanel} panel={panel} />
        </div>
      )}
    </div>
  );
}
