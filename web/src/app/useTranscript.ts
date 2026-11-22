import { useEffect, useState } from 'react';
import { ApiFailure, requestText } from '../lib/api';
import { captionsUrl, defaultChoice } from '../lib/captions';
import { streamsOf } from '../lib/endpoints';
import type { Lang } from '../lib/i18n';
import { isAuto, toTranscript, type TranscriptLine } from '../lib/transcript';
import { parseVtt } from '../lib/vtt';
import { useApp } from './context';
import { useAsync } from './useAsync';

// The transcript is the caption track the player would choose, read whole (issue #43: YouTube's
// own transcript endpoint answers 400 from the server's IP, the WebVTT of /api/captions does not).
async function loadTranscript(id: string, lang: Lang): Promise<TranscriptLine[]> {
  const tracks = (await streamsOf(id)).captions ?? [];
  const choice = defaultChoice(tracks, lang);
  if (!choice) throw new ApiFailure('no_transcript');
  const lines = toTranscript(
    parseVtt(await requestText(captionsUrl(id, choice))),
    isAuto(tracks, choice.track),
  );
  if (lines.length === 0) throw new ApiFailure('no_transcript');
  return lines;
}

export function useTranscript(id: string) {
  const { lang } = useApp();
  return useAsync(() => loadTranscript(id, lang), `${id}|${lang}`);
}

// The time of the page's video. Media events do not bubble, but a capturing listener on the
// document hears them.
export function useVideoTime(): number {
  const [time, setTime] = useState(0);
  useEffect(() => {
    const onTime = (e: Event) => e.target instanceof HTMLVideoElement && setTime(e.target.currentTime);
    document.addEventListener('timeupdate', onTime, true);
    return () => document.removeEventListener('timeupdate', onTime, true);
  }, []);
  return time;
}
