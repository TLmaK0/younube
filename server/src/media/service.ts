import type { Streams } from '../types.js';
import { badRequest, ApiError } from '../errors.js';
import { TtlCache } from './cache.js';
import { rewritePlaylist } from './hls.js';
import { toStreams } from './streams.js';
import { VIDEO_ID, YtDlpError, ytDlpInfo } from './ytdlp.js';

export class MediaService {
  private readonly cache = new TtlCache<Streams>(3 * 3600_000);

  constructor(
    private readonly ytDlp: string,
    private readonly resolve = ytDlpInfo,
    private readonly fetcher: typeof fetch = fetch,
    private readonly cookies?: string,
  ) {}

  streams(id: string): Promise<Streams> {
    if (!VIDEO_ID.test(id)) return Promise.reject(badRequest());
    return this.cache.get(id, async () =>
      toStreams(await this.resolve(this.ytDlp, id, this.cookies).catch(refused)),
    );
  }

  async master(id: string): Promise<string> {
    const { master } = await this.streams(id);
    if (!master) throw new ApiError('unavailable', 404);
    const res = await this.fetcher(master);
    if (!res.ok) throw new ApiError('upstream', 502);
    return rewritePlaylist(await res.text(), master);
  }
}

// YouTube's sign-in wall ("confirm you're not a bot") is told apart from a video that does not
// exist: the first one is fixed by the owner (cookies, a home connection), the second one is not.
const BOT_WALL = /confirm you.?re not a bot|sign in to confirm|LOGIN_REQUIRED/i;

export function refused(err: unknown): never {
  const text = err instanceof YtDlpError ? err.stderr : String(err);
  console.error(text.trim().split('\n').pop());
  throw BOT_WALL.test(text) ? new ApiError('bot_check', 403) : new ApiError('unavailable', 404);
}
