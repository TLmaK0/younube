import { useEffect, useState } from 'react';
import type { SearchFilters } from '../../../server/src/types';
import { useT } from '../app/context';
import {
  filterGroups,
  groupTitle,
  isOn,
  optionLabel,
  type FilterGroup,
  type FilterKey,
} from '../lib/searchFilters';
import { Icon } from './Icon';

type Pick = (key: FilterKey, value: string) => void;

function Column({ group, filters, onPick }: { group: FilterGroup; filters: SearchFilters; onPick: Pick }) {
  const t = useT();
  return (
    <section className="filters-group">
      <h3>{t(groupTitle(group.key))}</h3>
      {group.values.map((value) => (
        <button
          key={value}
          aria-pressed={isOn(filters, group.key, value)}
          onClick={() => onPick(group.key, value)}
        >
          {t(optionLabel(group.key, value))}
        </button>
      ))}
    </section>
  );
}

function Groups({ filters, onPick }: { filters: SearchFilters; onPick: Pick }) {
  return (
    <div className="filters-groups">
      {filterGroups.map((g) => (
        <Column key={g.key} group={g} filters={filters} onPick={onPick} />
      ))}
    </div>
  );
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
}

function Header({ onClose }: { onClose: () => void }) {
  const t = useT();
  return (
    <header>
      <h2>{t('filters.title')}</h2>
      <button className="icon-btn" aria-label={t('filters.close')} onClick={onClose}>
        <Icon name="close" />
      </button>
    </header>
  );
}

interface DialogProps {
  filters: SearchFilters;
  onPick: Pick;
  onClose: () => void;
}

function Dialog({ filters, onPick, onClose }: DialogProps) {
  const t = useT();
  useEscape(onClose);
  return (
    <div className="filters-backdrop" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('filters.title')}
        onClick={(e) => e.stopPropagation()}
      >
        <Header onClose={onClose} />
        <Groups filters={filters} onPick={onPick} />
      </div>
    </div>
  );
}

// YouTube's "Filtros" button and dialog: one click on an option applies it and closes the dialog.
export function SearchFiltersButton({ filters, onPick }: { filters: SearchFilters; onPick: Pick }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const pick: Pick = (key, value) => (setOpen(false), onPick(key, value));
  return (
    <>
      <button
        className="filters-btn"
        aria-haspopup="dialog"
        aria-label={t('filters.title')}
        onClick={() => setOpen(true)}
      >
        {t('filters.button')}
        <Icon name="tune" />
      </button>
      {open && <Dialog filters={filters} onPick={pick} onClose={() => setOpen(false)} />}
    </>
  );
}
