import { Innertube } from 'youtubei.js';

// One InnerTube session per process, created on first use. Spanish metadata from Spain, as the
// owner's reference captures were taken.
let session: Promise<Innertube> | undefined;

export function youtube(): Promise<Innertube> {
  session ??= Innertube.create({ lang: 'es', location: 'ES', retrieve_player: false }).catch(
    (err: unknown) => {
      session = undefined;
      throw err;
    },
  );
  return session;
}
