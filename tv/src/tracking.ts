// What is watched goes to the account (#81), as YouTube's TV client does and the former Java app's
// Tracking.java: the playback ping when a video starts and watch-time pings while it plays, so it
// shows in Historial and "Seguir viendo". Only signed in; failures are silent.
import { Platform } from 'youtubei.js';
import { youtube } from './youtube';

const TV_UA = 'Mozilla/5.0 (ChromiumStylePlatform) Cobalt/Version';
const CPN_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export type Tracking = { started: (at: number) => void; watched: (at: number, length: number, playing: boolean) => void };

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
  let last = 0;
  return {
    started(at) {
      last = at;
      ping(playback, `&ver=2&cpn=${cpn}&fs=0&rtn=0&rt=0&cmt=${fmt(at)}`);
    },
    watched(at, length, playing) {
      if (at <= last && playing) return;
      ping(watchtime, `&ver=2&cpn=${cpn}&cmt=${fmt(at)}&st=${fmt(last)}&et=${fmt(at)}&len=${fmt(length)}&state=${playing ? 'playing' : 'paused'}&final=${playing ? 0 : 1}`);
      last = at;
    },
  };
}
