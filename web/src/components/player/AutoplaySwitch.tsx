import { useT } from '../../app/context';
import { usePlayerSession } from '../../app/playerSession';
import { Icon } from '../Icon';

function Knob({ on }: { on: boolean }) {
  return (
    <span className="switch-track">
      <span className="switch-knob">
        <Icon name={on ? 'play' : 'pause'} size={14} />
      </span>
    </span>
  );
}

// YouTube's autoplay toggle: a small track with a knob holding a play or pause glyph. Remembered.
export function AutoplaySwitch() {
  const t = useT();
  const { autoplay, setAutoplay } = usePlayerSession();
  const label = t(autoplay ? 'player.autoplayOn' : 'player.autoplayOff');
  return (
    <button
      className={`ctrl wide-only autoplay-switch${autoplay ? ' on' : ''}`}
      aria-label={label}
      title={label}
      aria-pressed={autoplay}
      data-testid="autoplay"
      onClick={() => setAutoplay(!autoplay)}
    >
      <Knob on={autoplay} />
    </button>
  );
}
