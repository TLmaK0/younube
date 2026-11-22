import type { CaptionTrack } from '../../../server/src/types';
import { query } from './api';
import type { Lang } from './i18n';

// A caption choice: a track of the video, optionally machine-translated (YouTube's auto-translate).
export interface CaptionChoice {
  track: string;
  tlang?: string;
}

export function languageName(code: string, ui: Lang): string {
  let name = code;
  try {
    name = new Intl.DisplayNames([ui], { type: 'language', languageDisplay: 'standard' }).of(code) ?? code;
  } catch {
    // an unknown code is shown as it is
  }
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export const captionsUrl = (id: string, choice: CaptionChoice) =>
  `/api/captions/${encodeURIComponent(id)}${query({ lang: choice.track, tlang: choice.tlang })}`;

const base = (lang: string) => lang.split('-')[0];

// Like YouTube: an uploaded track in the UI's language, else the first uploaded one, else the
// auto-generated one.
export function defaultChoice(tracks: CaptionTrack[], ui: Lang): CaptionChoice | undefined {
  const manual = tracks.filter((t) => !t.auto);
  const pick = manual.find((t) => base(t.lang) === ui) ?? manual[0] ?? tracks[0];
  return pick && { track: pick.id };
}

// Auto-translate to the UI's language, offered when no track already speaks it.
export function translateChoice(tracks: CaptionTrack[], ui: Lang): CaptionChoice | undefined {
  const from = defaultChoice(tracks, ui);
  const speaks = tracks.some((t) => base(t.lang) === ui);
  return from && !speaks ? { track: from.track, tlang: ui } : undefined;
}

const choiceKey = (c?: CaptionChoice) => (c ? `${c.track}|${c.tlang ?? ''}` : '');

export const sameChoice = (a?: CaptionChoice, b?: CaptionChoice): boolean => choiceKey(a) === choiceKey(b);
