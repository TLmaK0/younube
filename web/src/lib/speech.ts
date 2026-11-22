// Voice search through the Web Speech API, which only some browsers have (Chrome and Edge as
// webkitSpeechRecognition). Where it is missing, the microphone button is not rendered at all.
export interface Recognition {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}

export type RecognitionCtor = new () => Recognition;

export function speechRecognition(win: object): RecognitionCtor | undefined {
  const w = win as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function transcriptOf(e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }): string {
  return Array.from(e.results)
    .map((r) => r[0]?.transcript ?? '')
    .join('')
    .trim();
}

// The reason codes a recognition ends with, mapped onto the ones the dialog can explain.
export type VoiceFailure = 'voice.denied' | 'voice.nomatch' | 'voice.failed';

export function voiceFailure(error: string): VoiceFailure {
  if (error === 'not-allowed' || error === 'service-not-allowed') return 'voice.denied';
  return error === 'no-speech' || error === 'aborted' ? 'voice.nomatch' : 'voice.failed';
}
