#!/usr/bin/env bash
# Holds a remote key on a device for a while, with real key repeats (issue #70): `input keyevent`
# only taps. Usage: scripts/tv-holdkey.sh <serial> <LEFT|RIGHT|keycode> <hold-ms> [repeat-ms] [first-repeat-ms]
set -euo pipefail
serial="$1"; key="$2"; shift 2
sdk="${ANDROID_HOME:-$HOME/Android/Sdk}"
case $key in LEFT) key=21;; RIGHT) key=22;; UP) key=19;; DOWN) key=20;; esac
src="$(cd "$(dirname "$0")/holdkey" && pwd)"
build="${TMPDIR:-/tmp}/younube-holdkey"
if [ ! -f "$build/classes.dex" ] || [ "$src/HoldKey.java" -nt "$build/classes.dex" ]; then
  mkdir -p "$build"
  jar="$(ls -d "$sdk"/platforms/android-3[0-9]*/android.jar | sort -V | tail -1)"
  d8="$(ls -d "$sdk"/build-tools/*/d8 | sort -V | tail -1)"
  javac -source 8 -target 8 -nowarn -cp "$jar" -d "$build" "$src/HoldKey.java" 2>/dev/null
  "$d8" --min-api 21 --output "$build" "$build/HoldKey.class"
fi
adb -s "$serial" push -q "$build/classes.dex" /data/local/tmp/holdkey.dex
adb -s "$serial" shell CLASSPATH=/data/local/tmp/holdkey.dex app_process / HoldKey "$key" "$@"
