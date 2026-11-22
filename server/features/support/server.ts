import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from '../../src/app.js';
import { loadConfig } from '../../src/config.js';

export interface Running {
  url: string;
  stateFile: string;
  close: () => Promise<void>;
}

// A real server on a real port, with its own state file so a feature never touches the user's.
export async function startServer(
  stateFile = join(mkdtempSync(join(tmpdir(), 'cp-')), 's.json'),
): Promise<Running> {
  const app = await buildApp(
    loadConfig({ ...process.env, PORT: '0', STATE_FILE: stateFile, WEB_DIST: '/nonexistent' }),
  );
  const address = await app.listen({ port: 0, host: '127.0.0.1' });
  return { url: address, stateFile, close: () => app.close() };
}
