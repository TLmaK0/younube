// A dubbed video's tracks (#93). The lines and names are the ones measured on 2026-11-30/12-01 for
// 0e3GPea1Tyg (MrBeast), URIs cut; YouTube's TV app shows the same names
// (art/reference/youtube-tv-7.32/player-settings-*.png).
import { audioTrack, captionsFor, hlsTracks } from '../src/audio';

const audio = (group: string, lang: string, name: string, id: string) =>
  `#EXT-X-MEDIA:URI="https://manifest.googlevideo.com/x",TYPE=AUDIO,GROUP-ID="${group}",LANGUAGE="${lang}",NAME="${name}",YT-EXT-AUDIO-CONTENT-ID="${id}",DEFAULT=NO,AUTOSELECT=YES`;
const subs = (lang: string, name: string) => `#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="vtt",LANGUAGE="${lang}",NAME="${name}",DEFAULT=NO,AUTOSELECT=YES,URI="https://v"`;
const master = [
  '#EXTM3U',
  audio('233', 'ar', 'العربية - dubbed', 'ar.3'),
  audio('233', 'en-US', 'American English - original', 'en-US.4'),
  audio('233', 'es', 'Español - dubbed', 'es.3'),
  audio('234', 'ar', 'العربية - dubbed', 'ar.3'),
  audio('234', 'en-US', 'American English - original', 'en-US.4'),
  audio('234', 'es', 'Español - dubbed', 'es.3'),
  subs('es', 'Español'),
  subs('en', 'English'),
  subs('ar', 'العربية'),
  '#EXT-X-STREAM-INF:BANDWIDTH=313538,CODECS="avc1.4D4015,mp4a.40.5",RESOLUTION=426x240,AUDIO="233",SUBTITLES="vtt"',
  'https://v/240a',
  '#EXT-X-STREAM-INF:BANDWIDTH=398254,CODECS="avc1.4D4015,mp4a.40.5",RESOLUTION=426x240,AUDIO="234",SUBTITLES="vtt"',
  'https://v/240b',
  '#EXT-X-STREAM-INF:BANDWIDTH=4699793,CODECS="avc1.640028,mp4a.40.2",RESOLUTION=1920x1080,AUDIO="234",SUBTITLES="vtt"',
  'https://v/1080',
].join('\n');
const player = {
  streamingData: {
    adaptiveFormats: [
      { audioTrack: { id: 'ar.3', displayName: 'Árabe' } },
      { audioTrack: { id: 'es.3', displayName: 'Español' } },
      { audioTrack: { id: 'en-US.4', displayName: 'Inglés (US) original' } },
    ],
  },
  captions: {
    playerCaptionsTracklistRenderer: {
      captionTracks: [
        { languageCode: 'ar', name: { simpleText: 'Árabe' }, baseUrl: 'https://www.youtube.com/api/timedtext?v=x&lang=ar' },
        { languageCode: 'es', name: { simpleText: 'Español' }, baseUrl: 'https://www.youtube.com/api/timedtext?v=x&lang=es' },
        { languageCode: 'en', kind: 'asr', name: { simpleText: 'Inglés (generados automáticamente)' }, baseUrl: 'https://www.youtube.com/api/timedtext?v=x&lang=en&kind=asr' },
        { languageCode: 'en', name: { simpleText: 'Inglés' }, baseUrl: 'https://www.youtube.com/api/timedtext?v=x&lang=en' },
      ],
    },
  },
};

test("audio: each language once, YouTube's names, in YouTube's order", () => {
  expect(hlsTracks(master, player).audio).toEqual([
    { lang: 'ar', name: 'العربية - dubbed', label: 'Árabe', original: false },
    { lang: 'es', name: 'Español - dubbed', label: 'Español', original: false },
    { lang: 'en-US', name: 'American English - original', label: 'Inglés (US) original', original: true },
  ]);
});

test("captions: YouTube's list, automatic ones too, as WebVTT; not the HLS's", () => {
  const c = hlsTracks(master, player).captions;
  expect(c.map(t => t.label)).toEqual(['Árabe', 'Español', 'Inglés (generados automáticamente)', 'Inglés']);
  expect(c[2]).toEqual({ lang: 'en', name: 'Inglés (generados automáticamente)', label: 'Inglés (generados automáticamente)', url: 'https://www.youtube.com/api/timedtext?v=x&lang=en&kind=asr&fmt=vtt', auto: true });
  expect(hlsTracks(master).captions).toEqual([]);
});

test('an automatic dub is a language like any other', () => {
  const m = ['#EXTM3U', audio('233', 'es-US', 'es-US - original', 'es-US.4'), audio('233', 'en-US', 'American English - dubbed-auto', 'en-US.10')].join('\n');
  expect(hlsTracks(m).audio.map(a => a.label)).toEqual(['American English', 'es-US original']);
});

test('qualities: each height once, at its highest bitrate', () => {
  expect(hlsTracks(master, player).qualities).toEqual([
    { height: 1080, bandwidth: 4699793 },
    { height: 240, bandwidth: 398254 },
  ]);
});

test('without the names, still usable; a single language has nothing to choose', () => {
  const t = hlsTracks(master);
  expect(t.audio.find(a => a.original)?.label).toBe('American English original');
  expect(hlsTracks(['#EXTM3U', audio('233', 'es', 'Español - original', 'es.4')].join('\n')).audio).toEqual([]);
  expect(hlsTracks('')).toEqual({ audio: [], captions: [], qualities: [] });
});

test('the original plays unless another is asked for', () => {
  const t = hlsTracks(master, player).audio;
  expect(audioTrack(t)?.lang).toBe('en-US');
  expect(audioTrack(t, 'Español - dubbed')?.lang).toBe('es');
  expect(audioTrack(t, 'gone')?.lang).toBe('en-US');
});

test('CC turns on the last chosen, else the language heard, else the app language', () => {
  const c = hlsTracks(master, player).captions;
  expect(captionsFor(c, 'Árabe', 'en-US')?.label).toBe('Árabe');
  expect(captionsFor(c, undefined, 'en-US')?.label).toBe('Inglés'); // made by hand first
  expect(captionsFor(c, undefined, 'fr', 'es')?.label).toBe('Español');
  expect(captionsFor(c, undefined, 'fr', 'en')?.label).toBe('Inglés');
  expect(captionsFor([], undefined, 'es')).toBeUndefined();
});
