// The house gates (AGENTS.md "Quality gates"). Each limit is the one the owner set:
// complexity <= 5, files < 150 lines, functions < 20 lines. eslint reports a value ABOVE `max`,
// so "< 150" is written max 149 and "< 20" is written max 19.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

const gates = {
  complexity: ['error', 5],
  'max-lines': ['error', { max: 149, skipBlankLines: false, skipComments: false }],
  'max-lines-per-function': ['error', { max: 19, skipBlankLines: false, skipComments: false }],
};

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/coverage/**',
      '**/node_modules/**',
      '**/.venv/**',
      'test-results/**',
      'playwright-report/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  { languageOptions: { globals: { ...globals.node, ...globals.browser } }, rules: gates },
  {
    files: ['web/src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    // Integration is the real app against RECORDED YouTube (issue #49): the replay is the app's own
    // upstream seam (server/src/upstream, UPSTREAM=replay), so nothing is injected by a test here:
    // no mocks, spies or fakes (bdd-integration-first).
    files: ['server/features/**'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'vi',
          property: 'mock',
          message: 'Integration drives the real app; only the upstream seam replays.',
        },
        {
          object: 'vi',
          property: 'spyOn',
          message: 'Integration drives the real app; only the upstream seam replays.',
        },
        {
          object: 'vi',
          property: 'fn',
          message: 'Integration drives the real app; only the upstream seam replays.',
        },
        {
          object: 'vi',
          property: 'stubGlobal',
          message: 'Integration drives the real app; only the upstream seam replays.',
        },
      ],
    },
  },
  {
    // Tests describe behaviour in one block per scenario; the function-length gate is about
    // product code, so it is lifted for describe/it callbacks only (the file and complexity gates stay).
    files: ['**/*.test.ts', 'server/features/**/*.ts', 'web/e2e/**/*.ts'],
    rules: { 'max-lines-per-function': 'off' },
  },
);
