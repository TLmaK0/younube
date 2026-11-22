import { useState } from 'react';
import { useT } from '../../app/context';
import type { HlsControl } from '../../app/useHls';
import { speeds } from '../../lib/time';
import { CtrlButton } from './CtrlButton';

type Panel = 'main' | 'quality' | 'speed';

interface Choice {
  key: number;
  label: string;
}

function ChoiceItem({
  choice,
  checked,
  pick,
}: {
  choice: Choice;
  checked: boolean;
  pick: (k: number) => void;
}) {
  return (
    <li className={checked ? 'checked' : ''} onClick={() => pick(choice.key)}>
      {choice.label}
    </li>
  );
}

function ChoiceList(props: {
  choices: Choice[];
  current: number;
  pick: (k: number) => void;
  testId?: string;
}) {
  return (
    <ul className="menu-list" data-testid={props.testId}>
      {props.choices.map((c) => (
        <ChoiceItem key={c.key} choice={c} checked={c.key === props.current} pick={props.pick} />
      ))}
    </ul>
  );
}

function useChoices(hls: HlsControl) {
  const t = useT();
  const auto = t('player.auto');
  const qualities = [
    { key: -1, label: auto },
    ...[...hls.qualities].reverse().map((q) => ({ key: q.index, label: `${q.height}p` })),
  ];
  const rates = speeds.map((s) => ({ key: s, label: s === 1 ? t('player.normal') : String(s) }));
  return { qualities, rates };
}

function Entry(props: { label: string; value: string; onClick: () => void; testId?: string }) {
  return (
    <li onClick={props.onClick} data-testid={props.testId}>
      <span>{props.label}</span>
      <span className="menu-value">{props.value} ›</span>
    </li>
  );
}

interface Props {
  hls: HlsControl;
  rate: number;
  setRate: (r: number) => void;
}

type PanelProps = Props & { panel: Panel; setPanel: (p: Panel | null) => void };

const labelOf = (list: Choice[], key: number) => list.find((c) => c.key === key)?.label ?? '';

function MainPanel({ hls, rate, setPanel }: PanelProps) {
  const t = useT();
  const { qualities, rates } = useChoices(hls);
  return (
    <ul className="menu-list">
      <Entry
        label={t('player.quality')}
        value={labelOf(qualities, hls.level)}
        onClick={() => setPanel('quality')}
        testId="quality-entry"
      />
      <Entry label={t('player.speed')} value={labelOf(rates, rate)} onClick={() => setPanel('speed')} />
    </ul>
  );
}

function Panels(props: PanelProps) {
  const { panel, setPanel, hls, rate, setRate } = props;
  const { qualities, rates } = useChoices(hls);
  if (panel === 'main') return <MainPanel {...props} />;
  if (panel === 'speed')
    return <ChoiceList choices={rates} current={rate} pick={(k) => (setRate(k), setPanel(null))} />;
  return (
    <ChoiceList
      choices={qualities}
      current={hls.level}
      pick={(k) => (hls.setLevel(k), setPanel(null))}
      testId="quality-list"
    />
  );
}

export function SettingsMenu(props: Props) {
  const t = useT();
  const [panel, setPanel] = useState<Panel | null>(null);
  return (
    <div className="settings">
      <CtrlButton
        icon="settings"
        label={t('player.settings')}
        testId="settings"
        onClick={() => setPanel(panel ? null : 'main')}
      />
      {panel && (
        <div className="settings-menu">
          <Panels {...props} panel={panel} setPanel={setPanel} />
        </div>
      )}
    </div>
  );
}
