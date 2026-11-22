import { execFile } from 'node:child_process';
import { access } from 'node:fs/promises';

export interface YtDlpFormat {
  format_id?: string;
  url?: string;
  manifest_url?: string;
  protocol?: string;
  vcodec?: string;
  acodec?: string;
  height?: number;
}

export interface YtDlpInfo {
  id: string;
  is_live?: boolean;
  duration?: number;
  formats?: YtDlpFormat[];
}

export const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

// yt-dlp is the project's own (server/.venv, installed by `npm run setup`). The id is validated
// and passed after `--`, as an argument array: no shell ever sees it.
export async function ytDlpInfo(bin: string, id: string): Promise<YtDlpInfo> {
  await access(bin).catch(() => {
    throw new Error(`yt-dlp not found at ${bin}: run npm run setup`);
  });
  const args = ['-J', '--no-warnings', '--no-playlist', '--', `https://www.youtube.com/watch?v=${id}`];
  return new Promise((resolve, reject) => {
    execFile(bin, args, { maxBuffer: 64 * 1024 * 1024, timeout: 60_000 }, (err, stdout) =>
      err ? reject(err) : resolve(JSON.parse(stdout) as YtDlpInfo),
    );
  });
}
