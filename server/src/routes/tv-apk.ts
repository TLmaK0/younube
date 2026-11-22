import type { FastifyInstance } from 'fastify';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';

// The Android TV app (issue #26), served from the LAN so the TV's Downloader app can install it.
// `npm run tv:apk` puts the latest CI build at TV_APK. HEAD (curl -I) comes for free from fastify.
export function tvApkRoutes(app: FastifyInstance, apkPath: string): void {
  app.get('/clearplay-tv.apk', async (_req, reply) => {
    const size = await fileSize(apkPath);
    if (size === undefined) return reply.code(404).send({ error: 'not_found' });
    return reply
      .type('application/vnd.android.package-archive')
      .header('content-length', size)
      .header('content-disposition', 'attachment; filename="clearplay-tv.apk"')
      .send(createReadStream(apkPath));
  });
}

async function fileSize(path: string): Promise<number | undefined> {
  const info = await stat(path).catch(() => undefined);
  return info?.isFile() ? info.size : undefined;
}
