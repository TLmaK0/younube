import { ApiError } from '../errors.js';
import { YtDlpError, ytDlpInfo, type YtDlpInfo } from '../media/ytdlp.js';
import { keyOf, type RequestKey } from './key.js';
import type { UpstreamSettings } from './settings.js';
import { load, save, type Recording } from './store.js';

export type Resolve = typeof ytDlpInfo;

// yt-dlp is upstream too: one recording per video id holds its JSON (status 200) or, for a video
// YouTube walls or does not know, the stderr it died with (status 500), which replays as the same
// YtDlpError. Cookies never enter the key: they change who asks, not which video.
export const ytDlpKey = (id: string): RequestKey => keyOf('yt-dlp', `yt-dlp -J watch?v=${id}`);

function replayed(recording: Recording): YtDlpInfo {
  if (recording.status !== 200) throw new YtDlpError(recording.text ?? '');
  return JSON.parse(recording.text ?? '') as YtDlpInfo;
}

function unrecorded(key: RequestKey): never {
  console.error(`UPSTREAM=replay: unrecorded upstream request ${key.id}: ${key.text}`);
  throw new ApiError('upstream', 502);
}

async function recordLive(dir: string, key: RequestKey, run: () => Promise<YtDlpInfo>): Promise<YtDlpInfo> {
  try {
    const info = await run();
    save(dir, key, { key: key.text, status: 200, headers: {}, text: JSON.stringify(info) });
    return info;
  } catch (err) {
    if (err instanceof YtDlpError)
      save(dir, key, { key: key.text, status: 500, headers: {}, text: err.stderr });
    throw err;
  }
}

export function seamYtDlp(settings: UpstreamSettings, live: Resolve = ytDlpInfo): Resolve {
  if (settings.mode === 'live') return live;
  return async (bin, id, cookies) => {
    const key = ytDlpKey(id);
    const recorded = load(settings.dir, key);
    if (recorded) return replayed(recorded);
    if (settings.mode === 'replay') return unrecorded(key);
    return recordLive(settings.dir, key, () => live(bin, id, cookies));
  };
}
