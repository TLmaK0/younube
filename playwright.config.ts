import { defineConfig } from '@playwright/test';

const port = Number(process.env.E2E_PORT ?? 8092);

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
  },
  webServer: {
    command: `PORT=${port} STATE_FILE=$(mktemp -d)/state.json node server/dist/index.js`,
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: false,
  },
});
