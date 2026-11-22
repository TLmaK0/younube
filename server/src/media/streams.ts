import type { Streams } from '../types.js';
import { captionTracks } from './captions.js';
import { chaptersOf, storyboardOf } from './storyboard.js';
import type { YtDlpFormat, YtDlpInfo } from './ytdlp.js';

const proxy = (url: string | undefined) => (url ? `/api/proxy?u=${encodeURIComponent(url)}` : undefined);
const byId = (formats: YtDlpFormat[], id: string) => formats.find((f) => f.format_id === id && f.url)?.url;
const hlsMaster = (formats: YtDlpFormat[]) =>
  formats.find((f) => f.protocol?.startsWith('m3u8') && f.manifest_url)?.manifest_url;

// The HLS master carries every quality and its audio (measured). The progressive itag 18 (360p,
// muxed) is offered only when YouTube lists it — measured absent on some calls for the same video.
// `audio` (itag 140, m4a) backs the audio-only mode.
export function toStreams(info: YtDlpInfo): Streams {
  const formats = info.formats ?? [];
  const master = hlsMaster(formats);
  return {
    id: info.id,
    live: info.is_live === true,
    duration: info.duration,
    hls: master && `/api/hls/${info.id}`,
    progressive: proxy(byId(formats, '18')),
    audio: proxy(byId(formats, '140')),
    master,
    ...captionTracks(info.subtitles, info.automatic_captions),
    storyboard: storyboardOf(formats),
    chapters: chaptersOf(info),
  };
}

// What the browser sees: upstream URLs (the master, the timedtext sources) stay on the server.
export function publicStreams(streams: Streams): Streams {
  const copy = { ...streams };
  delete copy.master;
  delete copy.captionSources;
  return copy;
}
