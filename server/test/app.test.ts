import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

function webDist(): string {
  const dir = mkdtempSync(join(tmpdir(), 'web-'));
  writeFileSync(join(dir, 'index.html'), '<html>clearplay</html>');
  return dir;
}

describe('app', () => {
  it('answers health', async () => {
    const app = await buildApp(loadConfig({ WEB_DIST: '/nonexistent' }));
    const res = await app.inject('/api/health');
    expect(res.json()).toEqual({ ok: true });
  });

  it('serves index.html for client routes and 404 json for unknown api routes', async () => {
    const app = await buildApp(loadConfig({ WEB_DIST: webDist() }));
    expect((await app.inject('/watch?v=x')).body).toContain('clearplay');
    const api = await app.inject('/api/nope');
    expect(api.statusCode).toBe(404);
    expect(api.json()).toEqual({ error: 'not_found' });
  });

  it('defaults the port to 8091 and honours PORT', () => {
    expect(loadConfig({}).port).toBe(8091);
    expect(loadConfig({ PORT: '9000' }).port).toBe(9000);
  });
});
