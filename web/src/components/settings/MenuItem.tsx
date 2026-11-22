import type { ReactNode } from 'react';
import { Icon } from '../Icon';
import type { IconName } from '../icons';

// One row of the masthead's ⋮ menu: icon, label and, for rows that open a page, a chevron.
export function MenuItem(props: { icon?: IconName; label: string; onClick: () => void; more?: boolean }) {
  return (
    <button type="button" role="menuitem" className="menu-item" onClick={props.onClick}>
      {props.icon ? <Icon name={props.icon} /> : <span className="menu-icon-gap" />}
      <span className="menu-label">{props.label}</span>
      {props.more && <Icon name="chevronRight" />}
    </button>
  );
}

// A choice inside a sub-page: a check mark in front of the one that is on.
export function MenuChoice(props: { label: string; on: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={props.on}
      className="menu-item"
      onClick={props.onPick}
    >
      {props.on ? <Icon name="check" /> : <span className="menu-icon-gap" />}
      <span className="menu-label">{props.label}</span>
    </button>
  );
}

export function SubPage(props: { title: string; back: () => void; backLabel: string; children: ReactNode }) {
  return (
    <>
      <header className="menu-head">
        <button type="button" className="icon-btn" aria-label={props.backLabel} onClick={props.back}>
          <Icon name="back" />
        </button>
        <h2>{props.title}</h2>
      </header>
      {props.children}
    </>
  );
}
