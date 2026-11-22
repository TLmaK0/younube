#!/usr/bin/env bash
# Downloads the latest Android TV APK that CI published (release tv-latest, issue #26) to TV_APK,
# where the server serves it at /clearplay-tv.apk for the TV's Downloader app.
set -euo pipefail

dest="${TV_APK:-$HOME/.youtubenoadds/clearplay-tv.apk}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

gh release download tv-latest --pattern clearplay-tv.apk --dir "$tmp"
mkdir -p "$(dirname "$dest")"
mv "$tmp/clearplay-tv.apk" "$dest"
echo "$dest ($(wc -c < "$dest") bytes) — the TV installs it from http://<this computer's IP>:8091/clearplay-tv.apk"
