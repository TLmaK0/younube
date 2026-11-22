import type { Streams } from '../types.js';
import { badRequest, ApiError } from '../errors.js';
import { TtlCache } from './cache.js';
import { rewritePlaylist } from './hls.js';
import { toStreams } from './streams.js';
import { VIDEO_ID, ytDlpInfo } from './ytdlp.js';

export class MediaService {
  private readonly cache = new TtlCache<Streams>(3 * 3600_000);

  constructor(
    private readonly ytDlp: string,
    private readonly resolve = ytDlpInfo,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  streams(id: string): Promise<Streams> {
    if (!VIDEO_ID.test(id)) return Promise.reject(badRequest());
    return this.cache.get(id, async () => toStreams(await this.resolve(this.ytDlp, id).catch(unavailable)));
  }

  async master(id: string): Promise<string> {
    const { master } = await this.streams(id);
    if (!master) throw new ApiError('unavailable', 404);
    const res = await this.fetcher(master);
    if (!res.ok) throw new ApiError('upstream', 502);
    return rewritePlaylist(await res.text(), master);
  }
}

function unavailable(err: unknown): never {
  console.error(err);
  throw new ApiError('unavailable', 404);
}
