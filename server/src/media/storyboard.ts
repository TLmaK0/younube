import type { Chapter, Storyboard } from '../types.js';
import type { YtDlpFormat, YtDlpInfo } from './ytdlp.js';

const proxied = (url: string) => `/api/proxy?u=${encodeURIComponent(url)}`;

type Board = YtDlpFormat & { width: number; height: number; fps: number };

const sized = (f: YtDlpFormat) => !!(f.width && f.height && f.fps);
const named = (f: YtDlpFormat) => /^sb\d+$/.test(String(f.format_id));
const hasSheets = (f: YtDlpFormat) => !!f.fragments?.length;
const isBoard = (f: YtDlpFormat): f is Board => sized(f) && named(f) && hasSheets(f);

function toBoard(best: Board): Storyboard {
  return {
    width: best.width,
    height: best.height,
    cols: best.columns ?? 1,
    rows: best.rows ?? 1,
    interval: 1 / best.fps,
    sheets: (best.fragments ?? []).map((f) => proxied(String(f.url))),
  };
}

// yt-dlp lists YouTube's storyboards as formats sb0..sb3; the widest one is the seek preview
// YouTube itself shows (160 or 320 px wide frames on a grid).
export function storyboardOf(formats: YtDlpFormat[] = []): Storyboard | undefined {
  const best = formats.filter(isBoard).sort((a, b) => b.width - a.width)[0];
  return best && toBoard(best);
}

// Chapters as yt-dlp found them (creator chapters, from the player or the description).
export function chaptersOf(info: YtDlpInfo): Chapter[] | undefined {
  const list = (info.chapters ?? []).map((c) => ({ start: c.start_time ?? 0, title: c.title ?? '' }));
  return list.length > 1 ? list : undefined;
}
