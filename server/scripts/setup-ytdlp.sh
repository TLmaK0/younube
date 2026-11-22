#!/usr/bin/env bash
# Installs yt-dlp INTO THE APP (server/.venv), never on the host (skill host-tools).
# Pinned so a stream resolution change is a reviewed commit, not a surprise.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -m venv .venv
.venv/bin/pip install --quiet --upgrade 'yt-dlp==2026.10.26'
.venv/bin/yt-dlp --version
