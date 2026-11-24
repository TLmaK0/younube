/// <reference lib="dom" />
// The remote on webOS (and a desktop browser): its keys arrive as keydown; arrows move the focus between
// focusable elements by position, as the native TV focus engines do (issue #73 prototype).
import React, { useEffect, useRef } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

export type Key = 'left' | 'right' | 'up' | 'down' | 'select' | 'playPause';

const KEYS: Record<number, Key> = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'select', 415: 'playPause', 19: 'playPause', 179: 'playPause' };
const BACK = new Set([461, 27, 8]); // webOS BACK, Escape, Backspace

const remotes = new Set<(k: Key) => void>();
const backs: Array<() => boolean> = [];

function focusables(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[tabindex="0"]')).filter(e => e.offsetParent !== null);
}

/** The nearest focusable in that direction, as Android's and tvOS's focus search. */
function move(dir: Key) {
  const from = document.activeElement as HTMLElement | null;
  const all = focusables();
  if (!from || !all.includes(from)) {
    all[0]?.focus();
    return;
  }
  const a = from.getBoundingClientRect();
  const ax = a.left + a.width / 2;
  const ay = a.top + a.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const e of all) {
    if (e === from) continue;
    const b = e.getBoundingClientRect();
    const bx = b.left + b.width / 2;
    const by = b.top + b.height / 2;
    const dx = bx - ax;
    const dy = by - ay;
    const ok = dir === 'left' ? b.right <= a.left + 1 : dir === 'right' ? b.left >= a.right - 1 : dir === 'up' ? b.bottom <= a.top + 1 : b.top >= a.bottom - 1;
    if (!ok) continue;
    const along = dir === 'left' || dir === 'right' ? Math.abs(dx) : Math.abs(dy);
    const across = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    const score = along + across * 3;
    if (score < bestScore) {
      bestScore = score;
      best = e;
    }
  }
  // Entering a FocusGuide from outside: go to its marked place.
  const guide = best?.closest('[data-guide]');
  if (guide && !guide.contains(from)) best = (guide.querySelector('[data-current="1"]') as HTMLElement | null) ?? best;
  best?.focus();
}

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', e => {
    if (BACK.has(e.keyCode)) {
      e.preventDefault();
      for (let i = backs.length - 1; i >= 0; i--) if (backs[i]()) return;
      return;
    }
    const k = KEYS[e.keyCode];
    if (!k) return;
    e.preventDefault();
    remotes.forEach(r => r(k));
    if (k === 'select') (document.activeElement as HTMLElement | null)?.click();
    else if (k !== 'playPause') move(k);
  });
  // hasTVPreferredFocus has no web version: give the focus to the first focusable when nothing has it.
  new MutationObserver(() => {
    if (!document.activeElement || document.activeElement === document.body) focusables()[0]?.focus();
  }).observe(document.documentElement, { childList: true, subtree: true });
}

/** Browsers repeat a held key as keydowns: no onHold needed, the repeats accelerate on their own. */
export function useRemote(onKey: (k: Key) => void, _onHold?: (k: 'left' | 'right', held: boolean) => void) {
  const ref = useRef(onKey);
  ref.current = onKey;
  useEffect(() => {
    const r = (k: Key) => ref.current(k);
    remotes.add(r);
    return () => {
      remotes.delete(r);
    };
  }, []);
}

export function useBack(onBack: () => boolean) {
  useEffect(() => {
    backs.push(onBack);
    return () => {
      const i = backs.indexOf(onBack);
      if (i >= 0) backs.splice(i, 1);
    };
  }, [onBack]);
}

/** See tv.tsx: here, a View marked data-guide, which move() enters at its data-current element. */
export function FocusGuide({ style, children }: { to: React.RefObject<any>; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  return (
    // @ts-expect-error dataSet is react-native-web's
    <View dataSet={{ guide: '1' }} style={style}>
      {children}
    </View>
  );
}
