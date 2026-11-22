import { defineConfig } from 'vitest/config';

// Unit tests. Coverage scope is every .ts module of server/src and web/src/lib (AGENTS.md says why
// .tsx components are measured by Playwright instead). The thresholds ARE the gate.
export default defineConfig({
  test: {
    include: ['server/test/**/*.test.ts', 'web/test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['server/src/**/*.ts', 'web/src/lib/**/*.ts'],
      exclude: ['server/src/index.ts', '**/*.d.ts', 'server/src/types.ts'],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
