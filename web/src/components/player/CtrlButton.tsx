import type { IconName } from '../icons';
import { Icon } from '../Icon';

export function CtrlButton(props: { icon: IconName; label: string; onClick: () => void; testId?: string }) {
  return (
    <button
      className="ctrl"
      aria-label={props.label}
      title={props.label}
      data-testid={props.testId}
      onClick={props.onClick}
    >
      <Icon name={props.icon} />
    </button>
  );
}
