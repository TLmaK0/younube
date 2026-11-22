import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { MediaService, refused } from '../src/media/service.js';
import { YtDlpError, ytDlpArgs } from '../src/media/ytdlp.js';

// The stderr line yt-dlp printed from this server on 2026-11-22 (issue #19).
const WALL =
  "ERROR: [youtube] fOT0BUpITw8: Sign in to confirm you're not a bot. This helps protect our community.";

describe('the sign-in wall (issue #19)', () => {
  it('maps yt-dlp bot-wall output to bot_check and anything else to unavailable', () => {
    expect(() => refused(new YtDlpError(WALL))).toThrow(
      expect.objectContaining({ reason: 'bot_check', status: 403 }),
    );
    expect(() => refused(new YtDlpError('ERROR: [youtube] x: Video unavailable'))).toThrow(
      expect.objectContaining({ reason: 'unavailable' }),
    );
    expect(() => refused(new Error('LOGIN_REQUIRED'))).toThrow(
      expect.objectContaining({ reason: 'bot_check' }),
    );
  });

  it('answers bot_check through the service', async () => {
    const media = new MediaService('/x', async () => Promise.reject(new YtDlpError(WALL)));
    await expect(media.streams('fOT0BUpITw8')).rejects.toMatchObject({ reason: 'bot_check' });
  });

  it('passes a configured cookies file to yt-dlp, before the -- separator', () => {
    expect(ytDlpArgs('aaaaaaaaaaa')).not.toContain('--cookies');
    const args = ytDlpArgs('aaaaaaaaaaa', '/home/me/cookies.txt');
    expect(args.slice(args.indexOf('--cookies'), args.indexOf('--cookies') + 2)).toEqual([
      '--cookies',
      '/home/me/cookies.txt',
    ]);
    expect(args.indexOf('--cookies')).toBeLessThan(args.indexOf('--'));
  });

  it('reads YT_COOKIES only when set', () => {
    expect(loadConfig({}).ytCookies).toBeUndefined();
    expect(loadConfig({ YT_COOKIES: '' }).ytCookies).toBeUndefined();
    expect(loadConfig({ YT_COOKIES: '/c.txt' }).ytCookies).toBe('/c.txt');
  });

  it('keeps the last stderr line as the message', () => {
    expect(new YtDlpError('a\nb\n').message).toBe('b');
  });
});
