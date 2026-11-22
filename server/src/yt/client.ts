import { Innertube } from 'youtubei.js';

// One InnerTube session per process, created on first use. Spanish metadata from Spain, as the
// owner's reference captures were taken.
let session: Promise<Innertube> | undefined;

function create(): Promise<Innertube> {
  session ??= Innertube.create({ lang: 'es', location: 'ES', retrieve_player: false }).catch(
    (err: unknown) => {
      session = undefined;
      throw err;
    },
  );
  return session;
}

let provider: () => Promise<Innertube> = create;

export function youtube(): Promise<Innertube> {
  return provider();
}

// The seam for UNIT tests only (server/test): integration features always talk to real YouTube,
// and eslint bans fakes under server/features.
export function useYoutubeForTests(fake: unknown): () => void {
  provider = () => Promise.resolve(fake as Innertube);
  return () => (provider = create);
}
