import { join } from 'node:path';

export type UpstreamMode = 'live' | 'record' | 'replay';

export interface UpstreamSettings {
  mode: UpstreamMode;
  /** where the recordings live: `<dir>/recordings/<host>/<key id>.json.gz` */
  dir: string;
}

const modes: readonly string[] = ['live', 'record', 'replay'];

// UPSTREAM says where every outbound byte comes from (issue #49): `live` YouTube (the default, so
// production is unchanged), `record` (live, and each new answer is written down) or `replay` (the
// recordings only; the network is never touched).
export function upstreamSettings(env: NodeJS.ProcessEnv, serverRoot: string): UpstreamSettings {
  const mode = env.UPSTREAM || 'live';
  if (!modes.includes(mode)) throw new Error(`UPSTREAM must be live, record or replay, not "${mode}"`);
  return {
    mode: mode as UpstreamMode,
    dir: env.UPSTREAM_DIR || join(serverRoot, 'fixtures', 'upstream'),
  };
}
