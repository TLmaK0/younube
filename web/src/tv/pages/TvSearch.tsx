import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useT } from '../../app/context';
import { useSuggestions } from '../../app/useSuggestions';
import { press, type OskKey } from '../../lib/osk';
import { Keyboard } from '../Keyboard';
import { searchRow } from '../loaders';
import { AsyncRow } from '../TvRow';

function Suggestions({ list, pick }: { list: string[]; pick: (q: string) => void }) {
  const t = useT();
  if (!list.length) return null;
  return (
    <ul className="tv-suggestions" aria-label={t('tv.suggestions')} data-testid="tv-suggestions">
      {list.slice(0, 6).map((s) => (
        <li key={s}>
          <button className="tv-suggestion" data-tv-id={`suggest:${s}`} onClick={() => pick(s)}>
            {s}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Results({ q }: { q: string }) {
  const t = useT();
  const load = useCallback(() => searchRow(q), [q]);
  return <AsyncRow key={q} id={`search-${q}`} title={t('tv.results')} load={load} autofocus />;
}

function useQuery() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const [typed, setTyped] = useState(q);
  const submit = (query: string) => query.trim() && setParams({ q: query.trim() });
  const onKey = (key: OskKey) =>
    'action' in key && key.action === 'search' ? submit(typed) : setTyped(press(typed, key));
  const pick = (s: string) => (setTyped(s), submit(s));
  return { q, typed, onKey, pick };
}

// Search, typed on an on-screen keyboard (the TV's own keyboard is unreliable in a WebView), with
// live suggestions beside it and the results in a row below.
export function TvSearch() {
  const t = useT();
  const { q, typed, onKey, pick } = useQuery();
  const suggestions = useSuggestions(typed, typed !== q);
  return (
    <div className="tv-page tv-search" data-testid="tv-search">
      <div className="tv-search-top">
        <div>
          <p className="tv-query" data-testid="tv-query">
            {typed || <span className="tv-query-hint">{t('tv.searchHint')}</span>}
          </p>
          <Keyboard onKey={onKey} autofocus={!q} />
        </div>
        <Suggestions list={suggestions} pick={pick} />
      </div>
      {q && <Results q={q} />}
    </div>
  );
}
