import { expect, type Page } from '@playwright/test';

export const RICK = 'dQw4w9WgXcQ';

// What the player box shows: playing past 2 s, or the reason it names. Starts a paused video
// muted, as a browser without a user gesture needs.
function readPlayer(): string {
  const alert = document.querySelector('.player [role=alert]');
  const video = document.querySelector<HTMLVideoElement>('.player video');
  const kick = (v: HTMLVideoElement) => {
    if (v.paused && !v.ended) void ((v.muted = true), v.play().catch(() => undefined));
    return v.currentTime > 2 ? 'plays' : 'waiting';
  };
  return alert ? `failed:${alert.getAttribute('data-reason')}` : video ? kick(video) : 'waiting';
}

// A recorded video PLAYS (issue #49): its media is in server/fixtures/upstream, so any reason the
// player names instead (bot_check, playback...) keeps the test red, and the poll says which.
export async function plays(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(readPlayer), { timeout: 60_000, intervals: [500] }).toBe('plays');
}

// Feeds every player on the page RICK's recorded streams: for specs whose subject is the UI around
// the player (shorts, TV, chapters), not which video YouTube lets this IP play.
export const feedRick = (page: Page) =>
  page.route(/\/api\/streams\/[A-Za-z0-9_-]{11}$/, (route) =>
    route.continue({
      url: route
        .request()
        .url()
        .replace(/[A-Za-z0-9_-]{11}$/, RICK),
    }),
  );

export const videoTime = (page: Page) =>
  page.evaluate(() => document.querySelector<HTMLVideoElement>('.player video')?.currentTime ?? -1);
