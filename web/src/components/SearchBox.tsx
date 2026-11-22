import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useT } from '../app/context';
import { Icon } from './Icon';

function useQuery(): [string, (q: string) => void, (e: FormEvent) => void] {
  const navigate = useNavigate();
  const current = useSearchParams()[0].get('search_query') ?? '';
  const [query, setQuery] = useState(current);
  useEffect(() => setQuery(current), [current]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim()) navigate(`/results?search_query=${encodeURIComponent(query.trim())}`);
  };
  return [query, setQuery, submit];
}

function ClearButton({ onClear }: { onClear: () => void }) {
  const t = useT();
  return (
    <button type="button" className="icon-btn" aria-label={t('search.clear')} onClick={onClear}>
      <Icon name="close" />
    </button>
  );
}

function SearchInput({ query, setQuery }: { query: string; setQuery: (q: string) => void }) {
  const t = useT();
  return (
    <div className="search-field">
      <input
        name="search_query"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('search.placeholder')}
        aria-label={t('search.placeholder')}
        autoComplete="off"
      />
      {query && <ClearButton onClear={() => setQuery('')} />}
    </div>
  );
}

export function SearchBox() {
  const t = useT();
  const [query, setQuery, submit] = useQuery();
  return (
    <form className="search" role="search" onSubmit={submit}>
      <SearchInput query={query} setQuery={setQuery} />
      <button type="submit" className="search-btn" aria-label={t('search.button')}>
        <Icon name="search" />
      </button>
    </form>
  );
}
