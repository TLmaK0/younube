import { useT } from '../app/context';
import { Icon } from '../components/Icon';
import type { IconName } from '../components/icons';
import { keyId, layout, type OskAction, type OskKey } from '../lib/osk';

const actionIcons: Partial<Record<OskAction, IconName>> = { delete: 'back', search: 'search' };

function KeyLabel({ k }: { k: OskKey }) {
  const t = useT();
  if ('char' in k) return <>{k.char}</>;
  const icon = actionIcons[k.action];
  return (
    <>
      {icon && <Icon name={icon} />}
      {t(`tv.key.${k.action}`)}
    </>
  );
}

function Key({ k, onKey, first }: { k: OskKey; onKey: (key: OskKey) => void; first: boolean }) {
  return (
    <button
      className={`tv-key${'action' in k ? ' tv-key-action' : ''}`}
      data-tv-id={keyId(k)}
      data-testid={keyId(k)}
      data-tv-autofocus={first || undefined}
      onClick={() => onKey(k)}
    >
      <KeyLabel k={k} />
    </button>
  );
}

/** YouTube TV's on-screen keyboard: a grid of keys typed with the D-pad and OK. */
export function Keyboard({ onKey, autofocus }: { onKey: (key: OskKey) => void; autofocus: boolean }) {
  return (
    <div className="tv-keyboard" data-testid="tv-keyboard">
      {layout.map((row, r) => (
        <div className="tv-keyboard-row" key={r}>
          {row.map((k, c) => (
            <Key key={keyId(k)} k={k} onKey={onKey} first={autofocus && !r && !c} />
          ))}
        </div>
      ))}
    </div>
  );
}
