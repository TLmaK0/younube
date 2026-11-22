import { useApp, useT } from '../../app/context';
import type { PlayerModel } from '../../app/usePlayer';
import { captionChoices, captionLabel, isChoice, type Choice } from '../../lib/captionMenu';
import { speeds } from '../../lib/time';
import { ChoiceList, PanelHeader } from './MenuParts';

export type Panel = 'main' | 'quality' | 'speed' | 'captions';
export type Sub = { m: PlayerModel; setPanel: (p: Panel | null) => void; done: () => void; back: () => void };

export function useChoices(m: PlayerModel) {
  const t = useT();
  const { lang } = useApp();
  const qualities: Choice<number>[] = [
    { key: -1, label: t('player.auto') },
    ...[...m.hls.qualities].reverse().map((q) => ({ key: q.index, label: `${q.height}p` })),
  ];
  const rates = speeds.map((s) => ({ key: s, label: s === 1 ? t('player.normal') : String(s) }));
  const captions = captionChoices(m.captions.tracks, lang, t);
  const captionValue = captionLabel(m.captions.tracks, m.captions.choice, lang, t);
  return { qualities, rates, captions, captionValue };
}

export const labelOf = <K,>(list: Choice<K>[], key: K) => list.find((c) => c.key === key)?.label ?? '';

function SpeedPanel({ m, done, back }: Sub) {
  const t = useT();
  const { rates } = useChoices(m);
  return (
    <>
      <PanelHeader title={t('player.speed')} back={back} />
      <ChoiceList
        choices={rates}
        isCurrent={(k) => k === m.state.rate}
        pick={(k) => (m.act.setRate(k), done())}
      />
    </>
  );
}

function CaptionsPanel({ m, done, back }: Sub) {
  const t = useT();
  const { captions } = useChoices(m);
  return (
    <>
      <PanelHeader title={t('player.captionsMenu')} back={back} />
      <ChoiceList
        choices={captions}
        isCurrent={isChoice(m.captions.choice)}
        pick={(k) => (m.captions.choose(k), done())}
        testId="captions-list"
      />
    </>
  );
}

function QualityPanel({ m, done, back }: Sub) {
  const t = useT();
  const { qualities } = useChoices(m);
  return (
    <>
      <PanelHeader title={t('player.quality')} back={back} />
      <ChoiceList
        choices={qualities}
        isCurrent={(k) => k === m.hls.level}
        pick={(k) => (m.hls.setLevel(k), done())}
        testId="quality-list"
      />
    </>
  );
}

export const subPanels = { speed: SpeedPanel, captions: CaptionsPanel, quality: QualityPanel };
