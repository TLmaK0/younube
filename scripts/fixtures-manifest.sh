#!/usr/bin/env bash
# Writes the MANIFEST.md of a capture (scripts/record.sh): where and when it was made, and what it holds.
set -euo pipefail
dir=$1
where=${CAPTURED_FROM:-"the project's own server: a datacenter IPv6, replaced in every recording by the documentation address 192.0.2.1 (issue #51)"}
cat <<MD
# Recorded upstream (issue #49)

CI runs every integration feature and every e2e spec against these recordings, never against the
live YouTube. Written by \`npm run record\`; do not edit by hand.

- **Captured:** $(date -u +%Y-%m-%dT%H:%MZ), from git $(git rev-parse --short HEAD)
- **From:** $where. InnerTube session lang \`es\`, location \`ES\`.
- **Tools:** yt-dlp $(server/.venv/bin/yt-dlp --version), youtubei.js $(node -p "require('./node_modules/youtubei.js/package.json').version")
- **Layout:** \`recordings/<host>/<key id>.json.gz\`, one answer each. \`zcat\` one to read its request
  key, status, headers and body. The key scheme is \`server/src/upstream/key.ts\`.
- **yt-dlp:** \`recordings/yt-dlp/\`, one per video id: its JSON, or the stderr it died with.
  \`jNQXAC9IVRw\` is recorded behind YouTube's sign-in wall ("confirm you're not a bot"), the
  walled video of the tests.
- **Media:** only \`dQw4w9WgXcQ\` plays. Its HLS master has every quality pointed at the smallest
  H.264 rendition and that rendition's audio, recorded whole (\`server/src/upstream/pin.ts\` says why).
- **\`placeholder.png\`:** in replay, the answer to an image nobody recorded (thumbnails are never
  compared pixel by pixel). Any other unrecorded request fails, naming its key.

| host | recordings | size |
|---|---|---|
$(for d in "$dir"/recordings/*/; do echo "| $(basename "$d") | $(ls "$d" | wc -l) | $(du -sh "$d" | cut -f1) |"; done)
| **total** | $(find "$dir/recordings" -type f | wc -l) | $(du -sh "$dir" | cut -f1) |
MD
