// The remote on Android TV and Apple TV: React Native's own TV events and BACK. See tv.web.ts for webOS.
import React, { useEffect, useRef } from 'react';
import { BackHandler, Platform, StyleProp, TVFocusGuideView, useTVEventHandler, View, ViewStyle } from 'react-native';

export type Key = 'left' | 'right' | 'up' | 'down' | 'select' | 'playPause';

/**
 * Every remote press, once; and a held LEFT/RIGHT as onHold(start) … onHold(stop). React Native sends
 * a press once, as action 1 (seen on the living-room Android TV and the Apple TV simulator), and a held
 * key not as repeats but as longLeft/longRight: 0 when the long press starts, 1 when it is released.
 */
// A long OK that opened something: its release must not also press. Pending from the long press's start
// until a moment after its end (longSelect 1), and only when the long press did something.
let longPending = false;
let longEnded = 0;

/** True (once) when the press arriving now is the release of a long OK: not a press. */
export function consumeLongPress(): boolean {
  const was = longPending && (longEnded === 0 || Date.now() - longEnded < 300);
  longPending = false;
  longEnded = 0;
  return was;
}

/**
 * A long OK (held): the focused card's menu. React Native sends it as longSelect, 0 when it starts and
 * 1 when it ends. `onLong` returns whether it did something (only then is the release swallowed).
 */
export function useLongSelect(onLong: () => boolean) {
  const cb = useRef(onLong);
  cb.current = onLong;
  useTVEventHandler(evt => {
    if (evt?.eventType !== 'longSelect') return;
    if (evt.eventKeyAction === 0) {
      longPending = cb.current();
      longEnded = 0;
    } else if (longPending) {
      longEnded = Date.now();
    }
  });
}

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

/**
 * A group the focus enters at one place (the rail: at the current section, not at the nearest
 * entry). Native: TVFocusGuideView. Mark that place with dataSet={{ current: '1' }} for webOS too.
 * With `trap`, the focus can't leave it (a menu over the page).
 */
export function FocusGuide({ to, trap, inside, style, children }: { to?: React.RefObject<any>; trap?: boolean; inside?: boolean; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const guide = useRef<any>(null);
  const edge = useRef<any>(null);
  // The destination's ref is set after the first render: give it to the guide after every render.
  useEffect(() => {
    if (!to?.current) return;
    if (Platform.OS === 'android') guide.current?.setDestinations?.([to.current]);
    else edge.current?.setDestinations?.([to.current]);
  });
  if (trap || Platform.OS === 'android') {
    return (
      <TVFocusGuideView ref={guide} autoFocus={trap} trapFocusUp={trap} trapFocusDown={trap} trapFocusLeft={trap} trapFocusRight={trap} style={style}>
        {children}
      </TVFocusGuideView>
    );
  }
  // tvOS ignores a guide that points inside itself: a thin guide along the group's right edge, which
  // the focus meets first coming from the right, sends it to the destination.
  return (
    <View style={style}>
      {children}
      {/* Only while the focus is outside: inside, a guide (or its destination changing with the
          section) moves tvOS's focus out of the rail (#76). */}
      {!inside ? (
        <TVFocusGuideView
          ref={edge}
          destinations={to?.current ? [to.current] : []}
          style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: 2 }}
        />
      ) : null}
    </View>
  );
}

/**
 * Gives the focus to a view a moment after it mounts. hasTVPreferredFocus loses when the view that had
 * the focus goes away at the same time (Android hands it to the first focusable, the rail).
 */
export function focusSoon(ref: React.RefObject<any>, delay = 80) {
  setTimeout(() => ref.current?.requestTVFocus?.(), delay);
}
