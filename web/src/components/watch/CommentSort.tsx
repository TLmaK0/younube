import { useState } from 'react';
import type { CommentSort as Sort } from '../../../../server/src/types';
import { useT } from '../../app/context';
import { SORTS } from '../../lib/watch';
import { Icon } from '../Icon';

function SortItem(props: { item: (typeof SORTS)[number]; active: boolean; pick: () => void }) {
  const t = useT();
  return (
    <li
      role="menuitemradio"
      aria-checked={props.active}
      className={props.active ? 'active' : ''}
      onClick={props.pick}
    >
      <span className="sort-title">{t(props.item.title)}</span>
      <span className="sort-hint">{t(props.item.hint)}</span>
    </li>
  );
}

function SortMenu(props: { sort: Sort; pick: (s: Sort) => void; close: () => void }) {
  return (
    <ul className="popup-menu sort-menu" role="menu" onMouseLeave={props.close}>
      {SORTS.map((s) => (
        <SortItem key={s.key} item={s} active={s.key === props.sort} pick={() => props.pick(s.key)} />
      ))}
    </ul>
  );
}

// youtube.com's "Ordenar por" menu: top comments or newest first.
export function CommentSort({ sort, onSort }: { sort: Sort; onSort: (s: Sort) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const pick = (key: Sort) => (setOpen(false), onSort(key));
  return (
    <span className="popup-anchor">
      <button
        className="sort-button"
        data-testid="comment-sort"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="sort" /> {t('watch.sortBy')}
      </button>
      {open && <SortMenu sort={sort} pick={pick} close={() => setOpen(false)} />}
    </span>
  );
}
