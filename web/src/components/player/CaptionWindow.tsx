import { useT } from '../../app/context';
import type { CaptionsControl } from '../../app/useCaptions';

// YouTube's caption look: white text on a translucent black box, centred above the controls.
export function CaptionWindow({ captions }: { captions: CaptionsControl }) {
  const t = useT();
  if (!captions.choice) return null;
  if (captions.failure)
    return (
      <div className="caption-window caption-failure" role="status" data-reason={captions.failure}>
        <span className="caption-text">{`${t('player.captionsFailed')}: ${t(`failure.${captions.failure}`)}`}</span>
      </div>
    );
  return (
    <div className="caption-window" data-testid="captions">
      {captions.lines.map((line, i) => (
        <span className="caption-text" key={i}>
          {line}
        </span>
      ))}
    </div>
  );
}
