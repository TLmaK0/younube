// YouTube's WebVTT read into cues (#93); the automatic sample is the shape measured 2026-12-01
// (timedtext …&kind=asr&fmt=vtt for 2mslWvQRV7E).
import { cueAt, parseVtt } from '../src/captions';

const asr = `WEBVTT
Kind: captions
Language: es

00:00:05.319 --> 00:00:06.630 align:start position:0%
 
Muy<00:00:05.480><c> buenos</c><00:00:05.720><c> días</c>

00:00:06.630 --> 00:00:06.640 align:start position:0%
Muy buenos días
 

00:00:06.640 --> 00:00:09.110 align:start position:0%
Muy buenos días
y<00:00:07.000><c> bienvenidos</c>
`;

test('automatic captions: tags gone, rolling lines kept, timed', () => {
  const c = parseVtt(asr);
  expect(c).toEqual([
    { start: 5.319, end: 6.63, text: 'Muy buenos días' },
    { start: 6.63, end: 6.64, text: 'Muy buenos días' },
    { start: 6.64, end: 9.11, text: 'Muy buenos días\ny bienvenidos' },
  ]);
  expect(cueAt(c, 5)).toBe('');
  expect(cueAt(c, 6)).toBe('Muy buenos días');
  expect(cueAt(c, 8)).toBe('Muy buenos días\ny bienvenidos');
  expect(cueAt(c, 10)).toBe('');
});

test('captions made by hand, with hours and entities', () => {
  const c = parseVtt('WEBVTT\n\n1\n01:00:00.000 --> 01:00:02.500\nTom &amp; Jerry\n');
  expect(c).toEqual([{ start: 3600, end: 3602.5, text: 'Tom & Jerry' }]);
  expect(cueAt(c, 3601)).toBe('Tom & Jerry');
});
