#!/usr/bin/env bash
# Downloads the latest Android TV APK that CI published (release tv-latest) to TV_APK and, if a TV
# is given, installs it there over ADB (issue #54: the app works on its own, no server needed).
# Usage: scripts/tv-apk.sh [TV_IP]
set -euo pipefail

dest="${TV_APK:-$HOME/.youtubenoadds/youtubenoadds-tv.apk}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

gh release download tv-latest --pattern youtubenoadds-tv.apk --dir "$tmp"
mkdir -p "$(dirname "$dest")"
mv "$tmp/youtubenoadds-tv.apk" "$dest"
echo "$dest ($(wc -c < "$dest") bytes)"

if [ -n "${1:-}" ]; then
  adb connect "$1:5555"
  adb -s "$1:5555" install -r "$dest"
fi
