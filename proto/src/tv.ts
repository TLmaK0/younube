// The remote on Android TV and Apple TV: React Native's own TV events and BACK. See tv.web.ts for webOS.
import { useEffect, useRef } from 'react';
import { BackHandler, useTVEventHandler } from 'react-native';

export type Key = 'left' | 'right' | 'up' | 'down' | 'select' | 'playPause';

/**
 * Every remote press, once; and a held LEFT/RIGHT as onHold(start) … onHold(stop). React Native sends
 * a press once, as action 1 (seen on the living-room Android TV and the Apple TV simulator), and a held
 * key not as repeats but as longLeft/longRight: 0 when the long press starts, 1 when it is released.
 */
export function useRemote(onKey: (k: Key) => void, onHold?: (k: 'left' | 'right', held: boolean) => void) {
  const key = useRef(onKey);
  key.current = onKey;
  const hold = useRef(onHold);
  hold.current = onHold;
  useTVEventHandler(evt => {
    if (!evt) return;
    const t = evt.eventType;
    if (t === 'longLeft' || t === 'longRight') {
      hold.current?.(t === 'longLeft' ? 'left' : 'right', evt.eventKeyAction === 0);
      return;
    }
    if (evt.eventKeyAction === 0) return; // a press's start, when a platform sends one
    if (['left', 'right', 'up', 'down', 'select', 'playPause'].includes(t)) key.current(t as Key);
  });
}

/** BACK: return true when handled. */
export function useBack(onBack: () => boolean) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, [onBack]);
}
