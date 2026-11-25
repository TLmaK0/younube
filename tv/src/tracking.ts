// What is watched goes to the account (#81), as YouTube's TV client does and the former Java app's
// Tracking.java: the playback ping when a video starts and watch-time pings while it plays, so it
// shows in Historial and "Seguir viendo". Only signed in; failures are silent.
import { Platform } from 'youtubei.js';
import { youtube } from './youtube';

const TV_UA = 'Mozilla/5.0 (ChromiumStylePlatform) Cobalt/Version';
const CPN_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/**
 * started(at): playback began at `at`. progress(at, length): every progress tick while playing; watch
 * time is the clock between ticks (a jump the clock doesn't explain is a seek: what came before is
 * reported and a new segment starts there), reported every 20 s. final(at, length): paused, ended or left — once until it plays again.
 */
export type Tracking = { started: (at: number) => void; progress: (at: number, length: number) => void; final: (at: number, length: number) => void };

const fmt = (s: number) => s.toFixed(3);
const url = (o: any): string | null => (o?.baseUrl ? (o.baseUrl.startsWith('//') ? 'https:' + o.baseUrl : o.baseUrl) : null);

/** The video's tracking addresses from the TV client's player (the Vision Pro one used for streams has none signed in); null signed out. */
export async function track(videoId: string): Promise<Tracking | null> {
  const it = await youtube();
  if (!it.session.logged_in) return null;
  const r: any = await it.actions.execute('/player', { videoId, cpn: '', racyCheckOk: true, contentCheckOk: true, client: 'TV', parse: false });
  const pt = (r.data ?? r).playbackTracking;
  const playback = url(pt?.videostatsPlaybackUrl);
  const watchtime = url(pt?.videostatsWatchtimeUrl);
  if (!playback && !watchtime) return null;
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const cpn = Array.from(bytes, b => CPN_CHARS[b % 64]).join('');
  const ping = (base: string | null, query: string) => {
    if (!base) return;
    const token = (it.session as any).oauth?.oauth2_tokens?.access_token;
    const headers: Record<string, string> = { 'User-Agent': TV_UA };
    if (token) headers.Authorization = 'Bearer ' + token;
    Platform.shim.fetch(base + query, { headers }).catch(() => {});
  };
  let segStart = 0; // where the segment being watched began
  let prev = 0; // the last tick's position
  let played = 0; // seconds played since the last report
  let finalSent = false;
  let prevAt = 0; // the clock at the last tick
  const report = (at: number, length: number, playing: boolean) =>
    ping(watchtime, `&ver=2&cpn=${cpn}&cmt=${fmt(at)}&st=${fmt(segStart)}&et=${fmt(at)}&len=${fmt(length)}&state=${playing ? 'playing' : 'paused'}&final=${playing ? 0 : 1}`);
  return {
    started(at) {
      segStart = prev = at;
      ping(playback, `&ver=2&cpn=${cpn}&fs=0&rtn=0&rt=0&cmt=${fmt(at)}`);
    },
    progress(at, length) {
      // Time played is the clock between ticks (a live stream's position barely moves inside its
      // window); a position jump that the clock doesn't explain is a seek.
      const now = Date.now();
      const wall = prevAt ? Math.min(3, (now - prevAt) / 1000) : 0;
      prevAt = now;
      const step = at - prev;
      if (Math.abs(step - wall) > 3 && played > 0) {
        report(prev, length, true);
        played = 0;
        segStart = at;
      } else if (Math.abs(step - wall) > 3) {
        segStart = at;
      } else {
        played += wall;
      }
      prev = at;
      finalSent = false;
      if (played >= 20) {
        report(at, length, true);
        played = 0;
        segStart = at;
      }
    },
    final(at, length) {
      prevAt = 0;
      if (finalSent) return;
      finalSent = true;
      report(at, length, false);
      played = 0;
      segStart = at;
    },
  };
}
