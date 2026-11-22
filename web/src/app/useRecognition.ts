import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../lib/i18n';
import {
  transcriptOf,
  voiceFailure,
  type Recognition,
  type RecognitionCtor,
  type VoiceFailure,
} from '../lib/speech';

export type VoiceStatus = 'voice.listening' | VoiceFailure;

function wire(r: Recognition, onText: (t: string) => void, setStatus: (s: VoiceStatus) => void) {
  let heard = false;
  let failed = false;
  r.onresult = (e) => {
    const text = transcriptOf(e);
    if (!text) return;
    heard = true;
    onText(text);
  };
  r.onerror = (e) => ((failed = true), setStatus(voiceFailure(e.error)));
  r.onend = () => void (!heard && !failed && setStatus('voice.nomatch'));
}

// One recognition per attempt, in the interface's language; ending without words is a reason too.
export function useRecognition(ctor: RecognitionCtor, lang: Lang, onText: (t: string) => void) {
  const [status, setStatus] = useState<VoiceStatus>('voice.listening');
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(onText);
  latest.current = onText;
  useEffect(() => {
    const r = new ctor();
    r.lang = lang === 'en' ? 'en-US' : 'es-ES';
    r.interimResults = false;
    wire(r, (t) => latest.current(t), setStatus);
    setStatus('voice.listening');
    r.start();
    return () => r.abort();
  }, [ctor, lang, attempt]);
  return { status, retry: () => setAttempt((n) => n + 1) };
}
