#!/usr/bin/env bash
# Builds the webOS app (issue #73): the React Native app through react-native-web, plus its JS service.
# Usage: scripts/webos-package.sh  → dist-webos/app (for the simulator: ares-launch -s 26 dist-webos/app)
#        and dist-webos/*.ipk (for a TV: ares-install).
set -euo pipefail
cd "$(dirname "$0")/.."
npx vite build
rm -rf dist-webos && mkdir -p dist-webos
cp -r dist-web dist-webos/app && cp webos/app/* dist-webos/app/
cp -r webos/service dist-webos/service
ares-package -o dist-webos dist-webos/app dist-webos/service
