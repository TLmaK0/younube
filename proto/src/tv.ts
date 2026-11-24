// The remote on Android TV and Apple TV: React Native's own TV events and BACK. See tv.web.ts for webOS.
import { useEffect } from 'react';
import { BackHandler, Platform, useTVEventHandler } from 'react-native';

export type Key = 'left' | 'right' | 'up' | 'down' | 'select' | 'playPause';

/** Every remote key press, once (Android TV sends down and up; tvOS sends a press once, as 1). */
export function useRemote(onKey: (k: Key) => void) {
  useTVEventHandler(evt => {
    if (!evt || evt.eventKeyAction === (Platform.OS === 'android' ? 1 : 0)) return;
    const t = evt.eventType as Key;
    if (['left', 'right', 'up', 'down', 'select', 'playPause'].includes(t)) onKey(t);
  });
}

/** BACK: return true when handled. */
export function useBack(onBack: () => boolean) {
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, [onBack]);
}
