import { useEffect, useMemo, useState, type RefObject } from 'react';
import { playerCommand, seekTarget, SEEK_STEP, type PlayerCommand } from '../lib/tvPlayer';
import { tvKey } from '../lib/tvKeys';

export type Panel = 'none' | 'controls' | 'related';

/** The controls show on demand and while paused, but never under the up-next row. */
export const controlsShown = (panel: Panel, playing: boolean): boolean =>
  panel === 'controls' || (panel === 'none' && !playing);

/** Plays with sound when the WebView allows it, muted when it only allows that. */
export function start(video: HTMLVideoElement): void {
  video
    .play()
    .catch(() => ((video.muted = true), video.play()))
    .catch(() => undefined);
}

const seek = (v: HTMLVideoElement, delta: number) =>
  (v.currentTime = seekTarget(v.currentTime, delta, v.duration));

function commands(show: (p: Panel) => void): Record<PlayerCommand, (v: HTMLVideoElement) => void> {
  return {
    toggle: (v) => (v.paused ? start(v) : v.pause(), show('controls')),
    back10: (v) => (seek(v, -SEEK_STEP), show('controls')),
    fwd10: (v) => (seek(v, SEEK_STEP), show('controls')),
    controls: () => show('controls'),
    related: () => show('related'),
    closeRelated: () => show('controls'),
  };
}

// The controls fade out a few seconds after the last key while the video plays.
function useAutoHide(panel: Panel, playing: boolean, setPanel: (p: Panel) => void, poke: number) {
  useEffect(() => {
    if (panel !== 'controls' || !playing) return;
    const timer = setTimeout(() => setPanel('none'), 5000);
    return () => clearTimeout(timer);
  }, [panel, playing, setPanel, poke]);
}

/**
 * The remote on the player. It listens in the capture phase and marks the keys it uses as
 * handled, so spatial navigation only sees the rest (Back, and the arrows of the up-next row).
 */
export function useTvPlayer(ref: RefObject<HTMLVideoElement>, playing: boolean): Panel {
  const [panel, setPanel] = useState<Panel>('controls');
  const [poke, setPoke] = useState(0);
  const run = useMemo(() => commands((p) => (setPanel(p), setPoke((n) => n + 1))), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const command = playerCommand(tvKey(e.key), panel === 'related');
      if (!command || !ref.current) return;
      e.preventDefault();
      run[command](ref.current);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [ref, panel, run]);
  useAutoHide(panel, playing, setPanel, poke);
  return panel;
}
