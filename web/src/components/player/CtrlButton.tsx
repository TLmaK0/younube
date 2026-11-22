import type { IconName } from '../icons';
import { Icon } from '../Icon';

interface Props {
  icon: IconName;
  label: string;
  onClick: () => void;
  testId?: string;
  pressed?: boolean;
  disabled?: boolean;
}

export function CtrlButton(props: Props) {
  return (
    <button
      className="ctrl"
      aria-label={props.label}
      title={props.label}
      data-testid={props.testId}
      aria-pressed={props.pressed}
      disabled={props.disabled}
      onClick={props.onClick}
    >
      <Icon name={props.icon} />
    </button>
  );
}
