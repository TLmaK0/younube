import { type ChangeEvent, type FormEvent } from 'react';
import { useT } from '../app/context';
import { searchHistory, useLocal } from '../app/local';
import { useQuery, useSearchInput } from '../app/useSearchBox';
import { useSuggestions } from '../app/useSuggestions';
import { forget, mergeSuggestions } from '../lib/searchHistory';
import { Icon } from './Icon';
import { Suggestions } from './Suggestions';

function ClearButton({ onClear }: { onClear: () => void }) {
  const t = useT();
  return (
    <button type="button" className="icon-btn" aria-label={t('search.clear')} onClick={onClear}>
      <Icon name="close" />
    </button>
  );
}

type Box = ReturnType<typeof useQuery>;

function handlers(box: Box) {
  return {
    onChange: (e: ChangeEvent<HTMLInputElement>) => (box.setQuery(e.target.value), box.setFocused(true)),
    onFocus: () => box.setFocused(true),
    onBlur: () => setTimeout(() => box.setFocused(false), 150),
  };
}

function SearchInput({ box, focus }: { box: Box; focus?: boolean }) {
  const t = useT();
  const input = useSearchInput(focus);
  return (
    <div className="search-field">
      <input
        ref={input}
        name="search_query"
        value={box.query}
        {...handlers(box)}
        placeholder={t('search.placeholder')}
        aria-label={t('search.placeholder')}
        autoComplete="off"
      />
      {box.query && <ClearButton onClear={() => box.setQuery('')} />}
    </div>
  );
}

function useItems(box: Box) {
  const history = useLocal(searchHistory);
  const live = useSuggestions(box.query, box.focused);
  return mergeSuggestions(history, live, box.query);
}

// `focus` moves the caret into the field when it turns true (the phone masthead opening it).
export function SearchBox({ focus }: { focus?: boolean }) {
  const t = useT();
  const box = useQuery();
  const items = useItems(box);
  const submit = (e: FormEvent) => (e.preventDefault(), box.go(box.query));
  const remove = (q: string) => searchHistory.update((h) => forget(h, q));
  return (
    <form className="search" role="search" onSubmit={submit}>
      <SearchInput box={box} focus={focus} />
      <button type="submit" className="search-btn" aria-label={t('search.button')}>
        <Icon name="search" />
      </button>
      {box.focused && items.length > 0 && <Suggestions items={items} onPick={box.go} onRemove={remove} />}
    </form>
  );
}
