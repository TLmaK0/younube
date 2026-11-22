import type { Choice } from '../../lib/captionMenu';
import type { IconName } from '../icons';
import { Icon } from '../Icon';

interface ListProps<K> {
  choices: Choice<K>[];
  isCurrent: (k: K) => boolean;
  pick: (k: K) => void;
  testId?: string;
}

export function ChoiceList<K>({ choices, isCurrent, pick, testId }: ListProps<K>) {
  return (
    <ul className="menu-list" data-testid={testId}>
      {choices.map((c) => (
        <li key={c.label} className={isCurrent(c.key) ? 'checked' : ''} onClick={() => pick(c.key)}>
          {c.label}
        </li>
      ))}
    </ul>
  );
}

interface EntryProps {
  icon: IconName;
  label: string;
  value?: string;
  onClick: () => void;
  testId?: string;
}

export function Entry({ icon, label, value, onClick, testId }: EntryProps) {
  return (
    <li className="menu-entry" onClick={onClick} data-testid={testId}>
      <Icon name={icon} />
      <span className="menu-label">{label}</span>
      {value !== undefined && (
        <span className="menu-value">
          {value}
          <Icon name="chevron" size={20} />
        </span>
      )}
    </li>
  );
}

export function PanelHeader({ title, back }: { title: string; back: () => void }) {
  return (
    <div className="menu-header" onClick={back}>
      <Icon name="back" size={20} />
      <span>{title}</span>
    </div>
  );
}
