import { FocusMemory } from '../lib/focusMemory';
import { nearest, type Direction } from '../lib/spatial';

// The DOM side of spatial navigation: which elements can take focus, and moving it.
const FOCUSABLE = 'a[href], button:not(:disabled)';

export const memory = new FocusMemory();

export const pageKey = (): string => window.location.pathname + window.location.search;

function visible(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

export function focusables(root: ParentNode): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(visible);
}

/** Focuses `el` and scrolls it into view: rows scroll sideways, the page keeps it centred. */
export function focusOn(el: HTMLElement): void {
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'center', inline: 'nearest' });
}

export function focusedIn(root: HTMLElement): HTMLElement | undefined {
  const el = document.activeElement;
  return el instanceof HTMLElement && el !== root && root.contains(el) ? el : undefined;
}

/** Where focus starts on a page: the remembered element, else the page's chosen one. */
export function startOf(root: HTMLElement, remembered?: string): HTMLElement | null {
  if (remembered) return root.querySelector<HTMLElement>(`[data-tv-id="${CSS.escape(remembered)}"]`);
  return root.querySelector<HTMLElement>('[data-tv-autofocus]');
}

// Entering a group from outside (the rail) lands on its current entry, not on whichever item
// happened to be level with the card focus came from.
function entryOf(next: HTMLElement, current: HTMLElement): HTMLElement {
  const group = next.closest<HTMLElement>('[data-tv-group]');
  if (!group || group.contains(current)) return next;
  return group.querySelector<HTMLElement>('[aria-current="page"]') ?? next;
}

const groupOf = (el: HTMLElement) => el.closest('[data-tv-group]');

// Up and down stay on their own side of a group (the rail): it is entered and left sideways only.
// Without this the rail, wide while it holds focus, lies "below" the first column of the page.
const reachable = (current: HTMLElement, dir: Direction) => (el: HTMLElement) =>
  el !== current && (dir === 'left' || dir === 'right' || groupOf(el) === groupOf(current));

export function move(root: HTMLElement, dir: Direction): void {
  const current = focusedIn(root);
  const all = focusables(root);
  if (!current) {
    const first = startOf(root) ?? all[0];
    return first && focusOn(first);
  }
  const others = all.filter(reachable(current, dir));
  const boxes = others.map((el) => el.getBoundingClientRect());
  const next = others[nearest(current.getBoundingClientRect(), boxes, dir)];
  if (next) focusOn(entryOf(next, current));
}
