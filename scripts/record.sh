#!/usr/bin/env bash
# Re-records every upstream answer the integration features and the e2e specs need (issue #49):
# both suites run once against the LIVE YouTube with UPSTREAM=record, which writes down each
# answer it has not seen yet in this capture. By hand only, never a CI job; review the diff after.
set -euo pipefail
cd "$(dirname "$0")/.."
dir=server/fixtures/upstream
rm -rf "$dir/recordings"
npm run setup
# One feature file, then one browser, at a time: a capture must agree with itself (the continuation
# a page asks for comes from the answer recorded before it).
UPSTREAM=record npx vitest run --config vitest.integration.config.ts --no-file-parallelism
npm run build
UPSTREAM=record npx playwright test --workers=1
# The capture host's IP is in every googlevideo URL: it is replaced by a fake one (issue #51).
npx tsx scripts/scrub-recordings.ts "$dir"
bash scripts/fixtures-manifest.sh "$dir" > "$dir/MANIFEST.md"
du -sh "$dir"
