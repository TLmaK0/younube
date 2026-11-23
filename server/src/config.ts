import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { upstreamSettings, type UpstreamSettings } from './upstream/settings.js';

const serverRoot = fileURLToPath(new URL('..', import.meta.url));

export interface Config {
  port: number;
  webDist: string;
  ytDlp: string;
  stateFile: string;
  tvApk: string;
  ytCookies?: string;
  upstream: UpstreamSettings;
}

const defaults = {
  PORT: '8091',
  WEB_DIST: join(serverRoot, '..', 'web', 'dist'),
  YT_DLP: join(serverRoot, '.venv', 'bin', 'yt-dlp'),
  STATE_FILE: join(homedir(), '.youtubenoadds', 'state.json'),
  TV_APK: join(homedir(), '.youtubenoadds', 'youtubenoadds-tv.apk'),
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const value = { ...defaults, ...env } as typeof defaults;
  return {
    port: Number(value.PORT),
    webDist: value.WEB_DIST,
    ytDlp: value.YT_DLP,
    stateFile: value.STATE_FILE,
    tvApk: value.TV_APK,
    ytCookies: env.YT_COOKIES || undefined,
    upstream: upstreamSettings(env, serverRoot),
  };
}
