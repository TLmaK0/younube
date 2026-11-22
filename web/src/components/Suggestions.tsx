import { Icon } from './Icon';

export function Suggestions({ items, onPick }: { items: string[]; onPick: (q: string) => void }) {
  return (
    <ul className="suggestions" role="listbox" data-testid="suggestions">
      {items.map((s) => (
        <li key={s} role="option" aria-selected={false} onMouseDown={(e) => (e.preventDefault(), onPick(s))}>
          <Icon name="search" size={20} />
          <span>{s}</span>
        </li>
      ))}
    </ul>
  );
}
