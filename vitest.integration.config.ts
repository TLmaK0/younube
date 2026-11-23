import { defineConfig } from 'vitest/config';

// Gherkin features: the real app (routes, youtubei.js parsing, our mappers, the HLS rewrite and the
// proxy) against RECORDED YouTube (issue #49): only the network edge is replayed, by the app's own
// upstream seam. UPSTREAM=replay is the default; `npm run test:live` drives the live YouTube and
// `npm run record` re-records. An answer that was never recorded fails the step, naming its key.
export default defineConfig({
  test: {
    include: ['server/features/**/*.spec.ts'],
    testTimeout: 60_000,
    hookTimeout: 60_000,
    env: { UPSTREAM: process.env.UPSTREAM ?? 'replay' },
  },
});
