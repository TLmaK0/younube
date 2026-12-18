// Voice search on the web: the browser's speech recognition, where there is one (same shape as voice.ts).
import type { Hearing, Listening } from './voice';
import { LOCALE } from './i18n';

const Recognition: any = (globalThis as any).SpeechRecognition ?? (globalThis as any).webkitSpeechRecognition;

export const voiceAvailable = (): Promise<boolean> => Promise.resolve(!!Recognition);

export function listen(h: Hearing = {}): Listening {
  if (!Recognition) return { done: Promise.resolve(null), stop: () => {}, cancel: () => {} };
  const r = new Recognition();
  r.lang = LOCALE;
  r.interimResults = true;
  r.maxAlternatives = 1;
  let heard: string | null = null;
  let cancelled = false;
  const done = new Promise<string | null>(resolve => {
    r.onresult = (e: any) => {
      heard = Array.from(e.results as ArrayLike<any>).map(x => x[0]?.transcript ?? '').join('') || null;
      if (heard) h.onPartial?.(heard);
    };
    r.onend = () => resolve(cancelled ? null : heard);
    r.onerror = () => resolve(cancelled ? null : heard);
  });
  r.onstart = () => h.onReady?.();
  r.start();
  return { done, stop: () => r.stop(), cancel: () => { cancelled = true; r.abort(); } };
}
