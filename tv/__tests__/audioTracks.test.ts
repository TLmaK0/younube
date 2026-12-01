// The audio languages of a dubbed video's HLS master playlist (#93). The lines are the ones measured
// on 2026-11-30 for 0e3GPea1Tyg, URIs cut.
import { audioLabel, audioTrack, audioTracks, captionTracks } from '../src/audio';

const media = (group: string, lang: string, name: string) =>
  `#EXT-X-MEDIA:URI="https://manifest.googlevideo.com/x",TYPE=AUDIO,GROUP-ID="${group}",LANGUAGE="${lang}",NAME="${name}",DEFAULT=NO,AUTOSELECT=YES`;
const dubbed = [
  '#EXTM3U',
  media('233', 'ar', 'العربية - dubbed'),
  media('233', 'en-US', 'American English - original'),
  media('233', 'es', 'Español - dubbed'),
  media('234', 'ar', 'العربية - dubbed'),
  media('234', 'en-US', 'American English - original'),
  media('234', 'es', 'Español - dubbed'),
  '#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="vtt",LANGUAGE="es",NAME="Español",DEFAULT=NO,AUTOSELECT=YES',
  '#EXT-X-STREAM-INF:BANDWIDTH=313538,CODECS="avc1.4D4015,mp4a.40.5",AUDIO="233",SUBTITLES="vtt"',
  'https://manifest.googlevideo.com/v',
].join('\n');

test('each language once, whatever the audio groups, and no subtitles', () => {
  expect(audioTracks(dubbed)).toEqual([
    { lang: 'ar', name: 'العربية - dubbed', original: false },
    { lang: 'en-US', name: 'American English - original', original: true },
    { lang: 'es', name: 'Español - dubbed', original: false },
  ]);
});

test('a video with a single language has nothing to choose', () => {
  expect(audioTracks(['#EXTM3U', media('233', 'es', 'Español - original'), media('234', 'es', 'Español - original')].join('\n'))).toEqual([]);
  expect(audioTracks('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nhttps://v')).toEqual([]);
});

test('the original plays unless another is asked for', () => {
  const t = audioTracks(dubbed);
  expect(audioTrack(t)?.lang).toBe('en-US');
  expect(audioTrack(t, 'Español - dubbed')?.lang).toBe('es');
  expect(audioTrack(t, 'gone')?.lang).toBe('en-US');
  expect(audioTrack([])).toBeUndefined();
});

test('captions once each, audio named for the menu', () => {
  const master = dubbed + '\n#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="vtt",LANGUAGE="en",NAME="English",DEFAULT=NO,AUTOSELECT=YES';
  expect(captionTracks(master)).toEqual([{ lang: 'es', name: 'Español' }, { lang: 'en', name: 'English' }]);
  expect(captionTracks('#EXTM3U')).toEqual([]);
  expect(audioTracks(dubbed).map(audioLabel)).toEqual(['العربية (doblado)', 'American English (original)', 'Español (doblado)']);
});
