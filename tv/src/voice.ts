// Voice search, as YouTube's: Android's speech recognizer listens inside the app (the remote's
// microphone on Android TV), with the words appearing as they're heard (VoiceModule.kt). Where there
// is none (Apple TV for now), `voiceAvailable` says no and the microphone isn't drawn.
import { DeviceEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { toast } from './Toast';

const V = NativeModules.Voice;

export type Hearing = {
  /** The words heard so far. */
  onPartial?: (text: string) => void;
  /** The voice's loudness, in dB (about -2 to 10), to animate the microphone. */
  onLevel?: (level: number) => void;
  /** The microphone is open (after the permission dialog, the first time). */
  onReady?: () => void;
};
export type Listening = {
  /** What was said; null if nothing was understood, it was cancelled, or the microphone isn't allowed. */
  done: Promise<string | null>;
  /** Stop listening now and keep what was heard. */
  stop: () => void;
  cancel: () => void;
};

export const voiceAvailable = (): Promise<boolean> => (V ? V.available() : Promise.resolve(false));

export function listen(h: Hearing = {}): Listening {
  let finish: (t: string | null) => void = () => {};
  let heard: string | null = null;
  let over = false;
  // A recognizer that never opens the microphone would leave "Habla ahora…" on screen for good.
  let deaf: ReturnType<typeof setTimeout> | undefined;
  const done = new Promise<string | null>(resolve => (finish = resolve));
  const sub = DeviceEventEmitter.addListener('voice', (e: { type: string; text?: string; level?: number }) => {
    if (over) return;
    if (e.type === 'partial' && e.text) h.onPartial?.((heard = e.text));
    else if (e.type === 'level') h.onLevel?.(e.level ?? 0);
    else if (e.type === 'ready') {
      clearTimeout(deaf);
      h.onReady?.();
    }
    else if (e.type === 'done' || e.type === 'error') end(e.text || heard);
  });
  function end(t: string | null) {
    if (over) return;
    over = true;
    clearTimeout(deaf);
    sub.remove();
    finish(t);
  }
  const allowed =
    Platform.OS === 'android'
      ? PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO).then(r => r === PermissionsAndroid.RESULTS.GRANTED)
      : Promise.resolve(true);
  // Android TV's recognizer is the Google app's: with that app disabled there is none, and the
  // microphone says so instead of listening to nothing.
  allowed
    .then(ok => (ok && V ? V.available().then((has: boolean) => (has ? true : (toast('La búsqueda por voz no está disponible: activa la app de Google en la TV'), false))) : false))
    .then(
      go => {
        if (!go || over) return end(null);
        V.start();
        deaf = setTimeout(() => {
          V.cancel();
          end(null);
        }, 8000);
      },
      () => end(null),
    );
  return {
    done,
    stop: () => V?.stop(),
    cancel: () => {
      V?.cancel();
      end(null);
    },
  };
}
