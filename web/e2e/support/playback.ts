import { expect, test, type Page } from '@playwright/test';

export type Playback = 'plays' | 'bot_check';

// What the player box shows: playing past 2 s, YouTube's sign-in wall (named), or another named
// failure. Starts a paused video muted, as a browser without a user gesture needs.
function readPlayer(): string {
  const alert = document.querySelector('.player [role=alert]');
  const video = document.querySelector<HTMLVideoElement>('.player video');
  const failed = () => {
    const reason = alert?.getAttribute('data-reason');
    return reason === 'bot_check' ? 'bot_check' : `failed:${reason}`;
  };
  const kick = (v: HTMLVideoElement) => {
    if (v.paused && !v.ended) void ((v.muted = true), v.play().catch(() => undefined));
    return v.currentTime > 2 ? 'plays' : 'waiting';
  };
  return alert ? failed() : video ? kick(video) : 'waiting';
}

const probe = (page: Page) => page.evaluate(readPlayer);

// The house rule for playback from a datacenter IP: the video plays, or the player NAMES
// YouTube's bot wall. Any other failure (e.g. `playback`) keeps the test red.
export async function playsOrBotWall(page: Page): Promise<Playback> {
  let state = 'waiting';
  await expect
    .poll(async () => (state = await probe(page)), { timeout: 60_000, intervals: [500] })
    .toMatch(/^(plays|bot_check)$/);
  if (state === 'bot_check')
    test.info().annotations.push({ type: 'bot_check', description: 'YouTube bot wall' });
  return state as Playback;
}

export const videoTime = (page: Page) =>
  page.evaluate(() => document.querySelector<HTMLVideoElement>('.player video')?.currentTime ?? -1);
