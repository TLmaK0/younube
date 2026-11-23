import { Innertube } from 'youtubei.js';
import { upstreamFetch } from '../upstream/index.js';

// One InnerTube session per mode and process, created on first use. Spanish metadata from Spain,
// as the owner's reference captures were taken. The restricted session is YouTube's own
// Restricted Mode: InnerTube's `enableSafetyMode`, so YouTube itself drops what it flags as
// mature (measured 2026-11-22: "autopsia real" 20 videos → 10, none shared).
const sessions = new Map<boolean, Promise<Innertube>>();

function create(restricted: boolean): Promise<Innertube> {
  const existing = sessions.get(restricted);
  if (existing) return existing;
  const session = Innertube.create({
    lang: 'es',
    location: 'ES',
    retrieve_player: false,
    enable_safety_mode: restricted,
    fetch: upstreamFetch,
  }).catch((err: unknown) => {
    sessions.delete(restricted);
    throw err;
  });
  sessions.set(restricted, session);
  return session;
}

let provider: (restricted: boolean) => Promise<Innertube> = create;

export function youtube(restricted = false): Promise<Innertube> {
  return provider(restricted);
}

// The seam for UNIT tests only (server/test). Integration features run the real InnerTube client;
// its network edge is the upstream seam (live, record or replay), and eslint bans fakes there.
export function useYoutubeForTests(fake: unknown): () => void {
  provider = () => Promise.resolve(fake as Innertube);
  return () => (provider = create);
}
