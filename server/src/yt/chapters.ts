import type { Chapter } from '../types.js';
import { at, bestImage, isNode, list, text } from './nodes.js';

// InnerTube's chapter markers live in the player bar's markers map, under DESCRIPTION_CHAPTERS
// (or AUTO_CHAPTERS for YouTube's generated ones).
function chapterList(overlays: unknown): unknown[] {
  const markers = list(at(overlays, 'decorated_player_bar', 'player_bar', 'markers_map'));
  const withChapters = markers.find((m) => list(at(m, 'value', 'chapters')).length > 0);
  return list(at(withChapters, 'value', 'chapters'));
}

function toChapter(node: unknown): Chapter[] {
  const title = text(at(node, 'title'));
  const millis = Number(at(node, 'time_range_start_millis'));
  if (!title || !Number.isFinite(millis)) return [];
  return [{ title, start: Math.floor(millis / 1000), thumbnail: bestImage(at(node, 'thumbnail')) }];
}

export function toChapters(overlays: unknown): Chapter[] | undefined {
  const chapters = chapterList(overlays).filter(isNode).flatMap(toChapter);
  return chapters.length ? chapters : undefined;
}

// "#OfficialMusicVideo #NeverGonnaGiveYouUp" → ["#OfficialMusicVideo", "#NeverGonnaGiveYouUp"].
export function toHashtags(superTitle: unknown): string[] | undefined {
  const tags = (text(at(superTitle, 'text')) ?? '').split(/\s+/).filter((t) => t.startsWith('#'));
  return tags.length ? tags : undefined;
}
