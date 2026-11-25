// Voice search on the web: the browser's speech recognition, where there is one.
const Recognition: any = (globalThis as any).SpeechRecognition ?? (globalThis as any).webkitSpeechRecognition;

export const voiceAvailable = (): Promise<boolean> => Promise.resolve(!!Recognition);

/** The words heard, or null if nothing was said or it was cancelled. */
export function listen(): Promise<string | null> {
  if (!Recognition) return Promise.resolve(null);
  return new Promise(resolve => {
    const r = new Recognition();
    r.lang = 'es-ES';
    r.maxAlternatives = 1;
    let words: string | null = null;
    r.onresult = (e: any) => { words = e.results?.[0]?.[0]?.transcript ?? null; };
    r.onend = () => resolve(words);
    r.onerror = () => resolve(null);
    r.start();
  });
}
