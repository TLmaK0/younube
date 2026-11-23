import { defineConfig } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 8092);

// Issue #49: the server answers from RECORDED YouTube (server/fixtures/upstream) unless UPSTREAM
// says otherwise: `record` (npm run record) or `live` (by hand).
const upstream = process.env.UPSTREAM ?? 'replay';

// In replay the browser cannot reach YouTube either: the thumbnails it loads straight from
// YouTube's hosts resolve to nothing, as on the CI runner whose /etc/hosts blocks them.
const youtubeHosts = [
  'youtube.com',
  '*.youtube.com',
  '*.ytimg.com',
  '*.ggpht.com',
  '*.googleusercontent.com',
  '*.googlevideo.com',
];
const offline = [`--host-resolver-rules=${youtubeHosts.map((h) => `MAP ${h} ~NOTFOUND`).join(', ')}`];

// e2e against the BUILT app served by the real server (npm run build first).
export default defineConfig({
  testDir: 'web/e2e',
  timeout: 60_000,
  expect: { timeout: 20_000 },
  retries: 0,
  use: {
    baseURL: `http://localhost:${port}`,
    viewport: { width: 1440, height: 900 },
    colorScheme: 'dark',
    locale: 'es-ES',
    launchOptions: { args: upstream === 'replay' ? offline : [] },
  },
  webServer: {
    command: `UPSTREAM=${upstream} PORT=${port} STATE_FILE=$(mktemp -d)/state.json node server/dist/index.js`,
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: false,
  },
});
