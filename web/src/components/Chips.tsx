export interface Chip<K extends string> {
  key: K;
  label: string;
}

interface Props<K extends string> {
  chips: Chip<K>[];
  active: K;
  onPick: (k: K) => void;
}

interface ButtonProps<K extends string> {
  chip: Chip<K>;
  active: boolean;
  onPick: (k: K) => void;
}

function ChipButton<K extends string>(props: ButtonProps<K>) {
  const { chip, active, onPick } = props;
  return (
    <button
      role="tab"
      aria-selected={active}
      className={`chip${active ? ' active' : ''}`}
      onClick={() => onPick(chip.key)}
    >
      {chip.label}
    </button>
  );
}

export function Chips<K extends string>({ chips, active, onPick }: Props<K>) {
  return (
    <div className="chips" role="tablist">
      {chips.map((c) => (
        <ChipButton key={c.key} chip={c} active={c.key === active} onPick={onPick} />
      ))}
    </div>
  );
}
