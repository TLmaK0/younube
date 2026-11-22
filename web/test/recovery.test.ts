import { describe, expect, it } from 'vitest';
import { afterStep, MAX_RELOADS, nextStep, type ErrorKind, type Step, type Tried } from '../src/lib/recovery';

// Walks the whole ladder: every fatal error of one kind until playback gives up.
function ladder(kind: ErrorKind, hasProgressive: boolean): Step[] {
  let tried: Tried = { network: 0, media: 0 };
  const steps: Step[] = [];
  for (let i = 0; i < 6; i++) {
    const step = nextStep(kind, tried, hasProgressive);
    steps.push(step);
    tried = afterStep(step, tried);
  }
  return steps;
}

describe('hls recovery', () => {
  it('reloads a failed network load with backoff, then falls back to the progressive file', () => {
    expect(ladder('network', true).slice(0, MAX_RELOADS + 1)).toEqual([
      { action: 'reload', delay: 1000 },
      { action: 'reload', delay: 2000 },
      { action: 'reload', delay: 4000 },
      { action: 'reload', delay: 8000 },
      { action: 'progressive' },
    ]);
  });

  it('recovers a media error once, then swapping the audio codec, then fails without a fallback', () => {
    expect(ladder('media', false).slice(0, 3)).toEqual([
      { action: 'recoverMedia' },
      { action: 'swapAudioCodec' },
      { action: 'fail' },
    ]);
  });

  it('does not retry an error it cannot recover', () => {
    expect(nextStep('other', { network: 0, media: 0 }, false)).toEqual({ action: 'fail' });
    expect(afterStep({ action: 'fail' }, { network: 1, media: 2 })).toEqual({ network: 1, media: 2 });
  });
});
