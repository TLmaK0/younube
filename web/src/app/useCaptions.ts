import { useCallback, useEffect, useState } from 'react';
import type { CaptionTrack, Streams } from '../../../server/src/types';
import { reasonOf, requestText, type FailureReason } from '../lib/api';
import { captionsUrl, defaultChoice, type CaptionChoice } from '../lib/captions';
import { readFlag, write } from '../lib/prefs';
import { cuesAt, parseVtt, type Cue } from '../lib/vtt';
import { useApp } from './context';

const store = typeof localStorage === 'undefined' ? undefined : localStorage;

export interface CaptionsControl {
  tracks: CaptionTrack[];
  choice?: CaptionChoice;
  lines: string[];
  failure?: FailureReason;
  choose(choice?: CaptionChoice): void;
  toggle(): void;
}

interface Loaded {
  cues: Cue[];
  failure?: FailureReason;
}

// Fetches the chosen track as WebVTT; a failure keeps its reason so the player can name it.
function useCues(id: string, choice: CaptionChoice | undefined): Loaded {
  const [loaded, setLoaded] = useState<Loaded>({ cues: [] });
  useEffect(() => {
    let live = true;
    setLoaded({ cues: [] });
    if (choice)
      requestText(captionsUrl(id, choice)).then(
        (text) => live && setLoaded({ cues: parseVtt(text) }),
        (err: unknown) => live && setLoaded({ cues: [], failure: reasonOf(err) }),
      );
    return () => void (live = false);
  }, [id, choice]);
  return loaded;
}

// CC on or off is remembered, like YouTube; the track itself follows the UI language.
export function useCaptions(streams: Streams, time: number): CaptionsControl {
  const { lang } = useApp();
  const tracks = streams.captions ?? [];
  const [choice, setChoice] = useState(() =>
    readFlag(store, 'captions', false) ? defaultChoice(tracks, lang) : undefined,
  );
  const { cues, failure } = useCues(streams.id, choice);
  const choose = useCallback(
    (c?: CaptionChoice) => (write(store, 'captions', c ? '1' : '0'), setChoice(c)),
    [],
  );
  const toggle = useCallback(
    () => choose(choice ? undefined : defaultChoice(streams.captions ?? [], lang)),
    [choose, choice, streams.captions, lang],
  );
  return { tracks, choice, lines: cuesAt(cues, time), failure, choose, toggle };
}
