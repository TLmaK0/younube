import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useT } from '../app/context';
import { useSuggestions } from '../app/useSuggestions';
import { Icon } from './Icon';
import { Suggestions } from './Suggestions';

function useQuery() {
  const navigate = useNavigate();
  const current = useSearchParams()[0].get('search_query') ?? '';
  const [query, setQuery] = useState(current);
  const [focused, setFocused] = useState(false);
  useEffect(() => setQuery(current), [current]);
  const go = (q: string) => {
    setFocused(false);
    if (q.trim()) navigate(`/results?search_query=${encodeURIComponent(q.trim())}`);
  };
  return { query, setQuery, focused, setFocused, go };
}

function ClearButton({ onClear }: { onClear: () => void }) {
  const t = useT();
  return (
    <button type="button" className="icon-btn" aria-label={t('search.clear')} onClick={onClear}>
      <Icon name="close" />
    </button>
  );
}

type Box = ReturnType<typeof useQuery>;

function SearchInput({ box }: { box: Box }) {
  const t = useT();
  return (
    <div className="search-field">
      <input
        name="search_query"
        value={box.query}
        onChange={(e) => (box.setQuery(e.target.value), box.setFocused(true))}
        onFocus={() => box.setFocused(true)}
        onBlur={() => setTimeout(() => box.setFocused(false), 150)}
        placeholder={t('search.placeholder')}
        aria-label={t('search.placeholder')}
        autoComplete="off"
      />
      {box.query && <ClearButton onClear={() => box.setQuery('')} />}
    </div>
  );
}

export function SearchBox() {
  const t = useT();
  const box = useQuery();
  const list = useSuggestions(box.query, box.focused);
  const submit = (e: FormEvent) => (e.preventDefault(), box.go(box.query));
  return (
    <form className="search" role="search" onSubmit={submit}>
      <SearchInput box={box} />
      <button type="submit" className="search-btn" aria-label={t('search.button')}>
        <Icon name="search" />
      </button>
      {box.focused && list.length > 0 && <Suggestions items={list} onPick={box.go} />}
    </form>
  );
}
