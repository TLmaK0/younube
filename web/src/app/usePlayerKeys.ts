import { useEffect, type RefObject } from 'react';
import { actionFor, clamp, type PlayerAction } from '../lib/time';

type Handlers = Record<PlayerAction, (v: HTMLVideoElement) => void>;

export function playerHandlers(fullscreen: () => void, theater: () => void): Handlers {
  return {
    toggle: (v) => void (v.paused ? v.play() : v.pause()),
    back10: (v) => (v.currentTime = clamp(v.currentTime - 10, 0, v.duration)),
    fwd10: (v) => (v.currentTime = clamp(v.currentTime + 10, 0, v.duration)),
    back5: (v) => (v.currentTime = clamp(v.currentTime - 5, 0, v.duration)),
    fwd5: (v) => (v.currentTime = clamp(v.currentTime + 5, 0, v.duration)),
    volUp: (v) => (v.volume = clamp(v.volume + 0.05, 0, 1)),
    volDown: (v) => (v.volume = clamp(v.volume - 0.05, 0, 1)),
    mute: (v) => (v.muted = !v.muted),
    fullscreen,
    theater,
  };
}

function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

function modified(e: KeyboardEvent): boolean {
  return e.ctrlKey || e.metaKey || e.altKey;
}

// YouTube's keyboard shortcuts, anywhere on the page except while typing.
export function usePlayerKeys(ref: RefObject<HTMLVideoElement>, handlers: Handlers): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = actionFor(e.key);
      const video = ref.current;
      if (!action || !video || typing(e.target) || modified(e)) return;
      e.preventDefault();
      handlers[action](video);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ref, handlers]);
}
