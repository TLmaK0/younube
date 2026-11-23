import { mkdtempSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

const APK = 'application/vnd.android.package-archive';
const BYTES = 'PK\u0003\u0004 not a real apk, but bytes';

function apkFile(): string {
  const file = join(mkdtempSync(join(tmpdir(), 'apk-')), 'clearplay-tv.apk');
  writeFileSync(file, BYTES);
  return file;
}

describe('GET /clearplay-tv.apk', () => {
  it('serves the file as an Android package when TV_APK exists', async () => {
    const app = await buildApp(loadConfig({ WEB_DIST: '/nonexistent', TV_APK: apkFile() }));
    const res = await app.inject('/clearplay-tv.apk');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe(APK);
    expect(res.headers['content-disposition']).toBe('attachment; filename="clearplay-tv.apk"');
    expect(res.body).toBe(BYTES);
  });

  it('answers HEAD (curl -I) with the same type and the length', async () => {
    const app = await buildApp(loadConfig({ WEB_DIST: '/nonexistent', TV_APK: apkFile() }));
    const res = await app.inject({ method: 'HEAD', url: '/clearplay-tv.apk' });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe(APK);
    expect(res.headers['content-length']).toBe(String(Buffer.byteLength(BYTES)));
  });

  it('answers 404 not_found when there is no APK, even with the web app served', async () => {
    const web = mkdtempSync(join(tmpdir(), 'web-'));
    writeFileSync(join(web, 'index.html'), '<html>clearplay</html>');
    const app = await buildApp(loadConfig({ WEB_DIST: web, TV_APK: join(web, 'missing.apk') }));
    const res = await app.inject('/clearplay-tv.apk');
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: 'not_found' });
  });

  it('defaults TV_APK to ~/.youtubenoadds/youtubenoadds-tv.apk', () => {
    expect(loadConfig({}).tvApk).toBe(join(homedir(), '.youtubenoadds', 'youtubenoadds-tv.apk'));
  });
});
