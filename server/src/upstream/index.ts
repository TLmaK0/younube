import { ytDlpInfo } from '../media/ytdlp.js';
import { seamFetch, type Fetch } from './fetch.js';
import type { UpstreamSettings } from './settings.js';
import { seamYtDlp, type Resolve } from './ytdlp.js';

/** Everything the server asks the outside world: HTTP (InnerTube, googlevideo, images) and yt-dlp. */
export interface Upstream {
  fetch: Fetch;
  ytDlp: Resolve;
}

let current: Upstream = { fetch: (input, init) => globalThis.fetch(input, init), ytDlp: ytDlpInfo };

// Set once per started server (app.ts) from UPSTREAM / UPSTREAM_DIR (issue #49).
export function useUpstream(settings: UpstreamSettings): Upstream {
  current = { fetch: seamFetch(settings, globalThis.fetch), ytDlp: seamYtDlp(settings) };
  return current;
}

// What youtubei.js is given as its `fetch`: looked up per request, so the InnerTube session (made
// once per process) always goes through the seam the running server was started with.
export const upstreamFetch: Fetch = (input, init) => current.fetch(input, init);
