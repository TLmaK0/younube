// What to do after a FATAL hls.js error, the way hls.js documents recovery: a network error
// reloads (a few times, backing off), a media error recovers once, then once more swapping the
// audio codec; when that is spent the progressive 360p file is tried; only then playback fails.
// A transient hiccup is never reported as "content unavailable".

export type ErrorKind = 'network' | 'media' | 'other';

export interface Tried {
  network: number;
  media: number;
}

export type Step =
  | { action: 'reload'; delay: number }
  | { action: 'recoverMedia' }
  | { action: 'swapAudioCodec' }
  | { action: 'progressive' }
  | { action: 'fail' };

export const MAX_RELOADS = 4;

function mediaRetry(tried: Tried): Step | undefined {
  if (tried.media > 1) return undefined;
  return tried.media === 0 ? { action: 'recoverMedia' } : { action: 'swapAudioCodec' };
}

function retry(kind: ErrorKind, tried: Tried): Step | undefined {
  if (kind === 'network' && tried.network < MAX_RELOADS)
    return { action: 'reload', delay: 1000 * 2 ** tried.network };
  return kind === 'media' ? mediaRetry(tried) : undefined;
}

export function nextStep(kind: ErrorKind, tried: Tried, hasProgressive: boolean): Step {
  return retry(kind, tried) ?? (hasProgressive ? { action: 'progressive' } : { action: 'fail' });
}

// The counters after taking `step`.
export function afterStep(step: Step, tried: Tried): Tried {
  if (step.action === 'reload') return { ...tried, network: tried.network + 1 };
  const media = step.action === 'recoverMedia' || step.action === 'swapAudioCodec';
  return media ? { ...tried, media: tried.media + 1 } : tried;
}
