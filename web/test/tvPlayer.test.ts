import { describe, expect, it } from 'vitest';
import type { Card } from '../../server/src/types';
import { nextVideo, playable, playerCommand, seekTarget, tvCards } from '../src/lib/tvPlayer';

const video = (id: string, extra: object = {}): Card => ({
  kind: 'video',
  id,
  title: id,
  thumbnail: '',
  live: false,
  duration: '3:00',
  ...extra,
});

describe('TV player keys', () => {
  it('toggles, seeks and opens panels while watching', () => {
    expect(playerCommand('ok', false)).toBe('toggle');
    expect(playerCommand('playPause', false)).toBe('toggle');
    expect(playerCommand('left', false)).toBe('back10');
    expect(playerCommand('rewind', false)).toBe('back10');
    expect(playerCommand('right', false)).toBe('fwd10');
    expect(playerCommand('forward', false)).toBe('fwd10');
    expect(playerCommand('up', false)).toBe('controls');
    expect(playerCommand('down', false)).toBe('related');
  });

  it('leaves Back to the page while watching, so it closes the player', () => {
    expect(playerCommand('back', false)).toBeUndefined();
    expect(playerCommand(undefined, false)).toBeUndefined();
  });

  it('lets the arrows and OK browse the up-next row, and up or Back close it', () => {
    expect(playerCommand('left', true)).toBeUndefined();
    expect(playerCommand('ok', true)).toBeUndefined();
    expect(playerCommand('up', true)).toBe('closeRelated');
    expect(playerCommand('back', true)).toBe('closeRelated');
    expect(playerCommand('playPause', true)).toBe('toggle');
  });
});

describe('seeking', () => {
  it('jumps 10 s within the video', () => {
    expect(seekTarget(30, 10, 100)).toBe(40);
    expect(seekTarget(95, 10, 100)).toBe(100);
    expect(seekTarget(4, -10, 100)).toBe(0);
  });

  it('does not cap a live stream or a video whose duration is unknown', () => {
    expect(seekTarget(30, 10, Infinity)).toBe(40);
    expect(seekTarget(30, 10, NaN)).toBe(40);
    expect(seekTarget(5, -10, 0)).toBe(0);
  });
});

describe('TV rows', () => {
  const plain = video('a');
  const live = video('live', { live: true, duration: undefined });
  const short: Card = { kind: 'short', id: 's', title: 's', thumbnail: '' };
  const cards: Card[] = [
    plain,
    live,
    video('nodur', { duration: undefined }),
    short,
    { kind: 'channel', id: 'c', name: 'c' },
    { kind: 'playlist', id: 'p', title: 'p', thumbnail: '' },
  ];

  it('keeps videos and channels, and only live videos on the live row', () => {
    expect(tvCards(cards).map((c) => c.id)).toEqual(['a', 'live', 'c']);
    expect(tvCards(cards, true).map((c) => c.id)).toEqual(['live', 'c']);
  });

  it('autoplays the first related video that is not live', () => {
    expect(nextVideo([short, live, plain])).toBe('a');
    expect(nextVideo([live])).toBeUndefined();
  });
});

describe('playable streams', () => {
  it('needs the HLS master or the progressive file; audio alone is no picture', () => {
    expect(playable({ id: 'a', live: false, hls: '/api/hls/a' })).toBe(true);
    expect(playable({ id: 'a', live: false, progressive: '/api/proxy?u=x' })).toBe(true);
    expect(playable({ id: 'a', live: false, audio: '/api/proxy?u=x' })).toBe(false);
  });
});
