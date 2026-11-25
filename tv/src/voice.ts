// Voice search: Android TV's own speech screen through the Voice native module (VoiceModule.kt).
// Where there is none (Apple TV for now), `voiceAvailable` says no and the microphone isn't drawn.
import { NativeModules } from 'react-native';

const V = NativeModules.Voice;

export const voiceAvailable = (): Promise<boolean> => (V ? V.available() : Promise.resolve(false));

/** The words heard, or null if nothing was said or it was cancelled. */
export const listen = (): Promise<string | null> => (V ? V.listen('Busca en YouNube') : Promise.resolve(null));
