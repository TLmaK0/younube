import type { Streams } from '../types.js';
import { badRequest, notFound, ApiError } from '../errors.js';
import { validLang, vttUrl } from './captions.js';
import { TtlCache } from './cache.js';
import { rewritePlaylist } from './hls.js';
import { toStreams } from './streams.js';
import { VIDEO_ID, YtDlpError, ytDlpInfo } from './ytdlp.js';

export class MediaService {
  private readonly cache = new TtlCache<Streams>(3 * 3600_000);
  // The master is asked for on every play; googlevideo rate-limits repeats (429, measured).
  private readonly masters = new TtlCache<string>(30 * 60_000);

  constructor(
    private readonly ytDlp: string,
    private readonly resolve = ytDlpInfo,
    private readonly fetcher: typeof fetch = fetch,
    private readonly cookies?: string,
  ) {}

  streams(id: string): Promise<Streams> {
    if (!VIDEO_ID.test(id)) return Promise.reject(badRequest());
    return this.cache.get(id, () => this.resolveOnce(id));
  }

  // yt-dlp sometimes comes back without the HLS master (measured: googlevideo answered its m3u8
  // request with 429); such an answer is served but not kept, so the next play asks again.
  private async resolveOnce(id: string): Promise<Streams> {
    const streams = toStreams(await this.resolve(this.ytDlp, id, this.cookies).catch(refused));
    if (!streams.master) this.cache.forget(id);
    return streams;
  }

  master(id: string): Promise<string> {
    return this.masters.get(id, () => this.loadMaster(id));
  }

  private async loadMaster(id: string): Promise<string> {
    const { master } = await this.streams(id);
    if (!master) throw new ApiError('unavailable', 404);
    const res = await this.fetcher(master);
    if (!res.ok) throw new ApiError('upstream', 502);
    return rewritePlaylist(await res.text(), master);
  }

  // One caption track as WebVTT, optionally machine-translated to `tlang` (YouTube's auto-translate).
  async captions(id: string, track: string, tlang?: string): Promise<string> {
    if (!validLang(tlang)) throw badRequest();
    const source = (await this.streams(id)).captionSources?.[track];
    if (!source) throw notFound();
    return this.vtt(vttUrl(source, tlang));
  }

  private async vtt(url: string): Promise<string> {
    const res = await this.fetcher(url);
    const text = res.ok ? await res.text() : '';
    if (!text.startsWith('WEBVTT')) throw new ApiError('upstream', 502);
    return text;
  }
}

// YouTube's sign-in wall ("confirm you're not a bot") is told apart from a video that does not
// exist: the first one is fixed by the owner (cookies, a home connection), the second one is not.
const BOT_WALL = /confirm you.?re not a bot|sign in to confirm|LOGIN_REQUIRED/i;

export function refused(err: unknown): never {
  if (err instanceof ApiError) throw err;
  const text = err instanceof YtDlpError ? err.stderr : String(err);
  console.error(text.trim().split('\n').pop());
  throw BOT_WALL.test(text) ? new ApiError('bot_check', 403) : new ApiError('unavailable', 404);
}
