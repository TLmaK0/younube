import { describe, expect, it } from 'vitest';
import { es } from '../src/i18n/es';
import { shortcutGroups } from '../src/lib/shortcuts';
import { speechRecognition, transcriptOf, voiceFailure, type RecognitionCtor } from '../src/lib/speech';

describe('voice search', () => {
  it('finds the standard or the prefixed constructor, or none', () => {
    const ctor = function Recognition() {} as unknown as RecognitionCtor;
    expect(speechRecognition({ SpeechRecognition: ctor })).toBe(ctor);
    expect(speechRecognition({ webkitSpeechRecognition: ctor })).toBe(ctor);
    expect(speechRecognition({})).toBeUndefined();
  });

  it('joins the best alternative of every result', () => {
    expect(transcriptOf({ results: [[{ transcript: 'lofi ' }], [{ transcript: 'beats' }], []] })).toBe(
      'lofi beats',
    );
  });

  it('explains why a recognition ended', () => {
    expect(voiceFailure('not-allowed')).toBe('voice.denied');
    expect(voiceFailure('service-not-allowed')).toBe('voice.denied');
    expect(voiceFailure('no-speech')).toBe('voice.nomatch');
    expect(voiceFailure('aborted')).toBe('voice.nomatch');
    expect(voiceFailure('network')).toBe('voice.failed');
  });
});

describe('keyboard shortcuts', () => {
  it('lists only labels the text table has', () => {
    const keys = shortcutGroups.flatMap((g) => [g.title, ...g.items.map((i) => i.label)]);
    for (const k of keys) expect(es[k]).toBeTruthy();
  });
});
