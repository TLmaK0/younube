import { useEffect, type RefObject } from 'react';
import { actionFor, clamp, type PlayerAction } from '../lib/time';

export type Handlers = Partial<Record<PlayerAction, (v: HTMLVideoElement) => void>>;
type Extra = Record<'fullscreen' | 'theater' | 'captions' | 'miniplayer', () => void>;

export function playerHandlers(extra: Extra): Handlers {
  return {
    ...extra,
    toggle: (v) => void (v.paused ? v.play() : v.pause()),
    back10: (v) => (v.currentTime = clamp(v.currentTime - 10, 0, v.duration)),
    fwd10: (v) => (v.currentTime = clamp(v.currentTime + 10, 0, v.duration)),
    back5: (v) => (v.currentTime = clamp(v.currentTime - 5, 0, v.duration)),
    fwd5: (v) => (v.currentTime = clamp(v.currentTime + 5, 0, v.duration)),
    volUp: (v) => (v.volume = clamp(v.volume + 0.05, 0, 1)),
    volDown: (v) => (v.volume = clamp(v.volume - 0.05, 0, 1)),
    mute: (v) => (v.muted = !v.muted),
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

const ignored = (e: KeyboardEvent) => typing(e.target) || modified(e);

// YouTube's keyboard shortcuts, anywhere on the page except while typing.
export function usePlayerKeys(ref: RefObject<HTMLVideoElement>, handlers: Handlers): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const action = actionFor(e.key);
      const handler = action && handlers[action];
      const video = ref.current;
      if (!handler || !video || ignored(e)) return;
      e.preventDefault();
      handler(video);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ref, handlers]);
}
