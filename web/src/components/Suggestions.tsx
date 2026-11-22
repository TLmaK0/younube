import type { MouseEvent } from 'react';
import { useT } from '../app/context';
import type { SuggestionItem } from '../lib/searchHistory';
import { Icon } from './Icon';

interface Props {
  items: SuggestionItem[];
  onPick: (q: string) => void;
  onRemove: (q: string) => void;
}

function Remove({ onRemove }: { onRemove: () => void }) {
  const t = useT();
  const press = (e: MouseEvent) => (e.preventDefault(), e.stopPropagation(), onRemove());
  return (
    <button type="button" className="link remove" onMouseDown={press}>
      {t('search.remove')}
    </button>
  );
}

function Item({ item, onPick, onRemove }: { item: SuggestionItem } & Omit<Props, 'items'>) {
  const pick = (e: MouseEvent) => (e.preventDefault(), onPick(item.text));
  return (
    <li role="option" aria-selected={false} data-history={item.history || undefined} onMouseDown={pick}>
      <Icon name={item.history ? 'history' : 'search'} size={20} />
      <span>{item.text}</span>
      {item.history && <Remove onRemove={() => onRemove(item.text)} />}
    </li>
  );
}

// YouTube's dropdown: past searches with a clock and "Quitar", then the live suggestions.
export function Suggestions({ items, onPick, onRemove }: Props) {
  return (
    <ul className="suggestions" role="listbox" data-testid="suggestions">
      {items.map((s) => (
        <Item key={`${s.history}-${s.text}`} item={s} onPick={onPick} onRemove={onRemove} />
      ))}
    </ul>
  );
}
