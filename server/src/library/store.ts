import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { Library } from '../types.js';

export const emptyLibrary = (): Library => ({
  subscriptions: [],
  history: [],
  watchLater: [],
  liked: [],
  playlists: [],
});

// One JSON file, the household's only state. Writes are serialised and atomic (temp + rename), so a
// crash mid-write leaves the previous version, never half a file.
export class LibraryStore {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly file: string) {}

  async read(): Promise<Library> {
    const raw = await readFile(this.file, 'utf8').catch((err: NodeJS.ErrnoException) => {
      if (err.code === 'ENOENT') return undefined;
      throw err;
    });
    return raw ? { ...emptyLibrary(), ...(JSON.parse(raw) as Partial<Library>) } : emptyLibrary();
  }

  update(change: (lib: Library) => Library): Promise<Library> {
    const next = this.queue.then(async () => {
      const lib = change(await this.read());
      await mkdir(dirname(this.file), { recursive: true });
      const tmp = `${this.file}.${process.pid}.tmp`;
      await writeFile(tmp, JSON.stringify(lib, null, 1));
      await rename(tmp, this.file);
      return lib;
    });
    this.queue = next.catch(() => undefined);
    return next;
  }
}
