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
  width?: number;
  rows?: number;
  columns?: number;
  fps?: number;
  fragments?: { url?: string; duration?: number }[];
}

export interface YtDlpSub {
  ext?: string;
  url?: string;
}

export type YtDlpSubs = Record<string, YtDlpSub[]>;

export interface YtDlpInfo {
  id: string;
  is_live?: boolean;
  duration?: number;
  formats?: YtDlpFormat[];
  subtitles?: YtDlpSubs;
  automatic_captions?: YtDlpSubs;
  chapters?: { start_time?: number; title?: string }[] | null;
}

export const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

// The argv, never a shell string: the id is validated and goes after `--`. A cookies file, when
// the owner configures one (YT_COOKIES), lets yt-dlp past YouTube's sign-in wall (issue #19).
export function ytDlpArgs(id: string, cookies?: string): string[] {
  const auth = cookies ? ['--cookies', cookies] : [];
  return ['-J', '--no-warnings', '--no-playlist', ...auth, '--', `https://www.youtube.com/watch?v=${id}`];
}

export class YtDlpError extends Error {
  constructor(readonly stderr: string) {
    super(stderr.trim().split('\n').pop() ?? 'yt-dlp failed');
  }
}

// yt-dlp is the project's own (server/.venv, installed by `npm run setup`).
export async function ytDlpInfo(bin: string, id: string, cookies?: string): Promise<YtDlpInfo> {
  await access(bin).catch(() => {
    throw new Error(`yt-dlp not found at ${bin}: run npm run setup`);
  });
  return new Promise((resolve, reject) => {
    execFile(
      bin,
      ytDlpArgs(id, cookies),
      { maxBuffer: 64 * 1024 * 1024, timeout: 60_000 },
      (err, stdout, stderr) =>
        err ? reject(new YtDlpError(String(stderr))) : resolve(JSON.parse(stdout) as YtDlpInfo),
    );
  });
}
