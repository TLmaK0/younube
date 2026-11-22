import { defineConfig } from 'vitest/config';

// Gherkin features against the REAL YouTube. A step that cannot reach it fails; nothing skips.
export default defineConfig({
  test: { include: ['server/features/**/*.spec.ts'], testTimeout: 60_000, hookTimeout: 60_000 },
});
