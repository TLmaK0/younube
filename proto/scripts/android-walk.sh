#!/usr/bin/env bash
# Walks the prototype on an Android TV device or emulator (#73) and saves a screenshot per step.
# Usage: scripts/android-walk.sh <serial> <out-dir>
set -euo pipefail
E="$1"; O="$2"; mkdir -p "$O"
here="$(cd "$(dirname "$0")" && pwd)"
a() { adb -s "$E" "$@"; }
k() { a shell input keyevent "KEYCODE_$1"; sleep "${2:-0.7}"; }
hold() { "$here/../../scripts/tv-holdkey.sh" "$E" "$1" "$2" >/dev/null; sleep 1; }
shot() { a shell screencap -p /sdcard/walk.png; a pull -q /sdcard/walk.png "$O/$1.png"; }
# Never interrupt someone watching: only walk a device whose screen is the launcher or YouNube.
front="$(a shell dumpsys activity activities | grep -m1 mResumedActivity || true)"
case "$front" in *launcher*|*Launcher*|*com.younube.tv*|"") ;; *) echo "busy: $front" >&2; exit 1;; esac
a shell am force-stop com.younube.tv
a shell monkey -p com.younube.tv -c android.intent.category.LEANBACK_LAUNCHER 1 >/dev/null 2>&1
sleep 18;                                   shot 01-home
k DPAD_DOWN 1.2;                            shot 02-row2
k DPAD_UP 1; k DPAD_UP 1;                   shot 03-searchbox
k DPAD_DOWN 1; k DPAD_LEFT 1.2;             shot 04-rail
for s in 05-shorts 06-subscriptions 07-library 08-gaming 09-live 10-podcasts 11-music 12-news 13-sports; do
  k DPAD_DOWN 6;                            shot "$s"
done
k DPAD_DOWN 3;                              shot 14-settings
k BACK 1.5;                                 shot 15-back-to-home
k DPAD_RIGHT 1; k DPAD_CENTER 14;           shot 16-player
k DPAD_CENTER 1.2;                          shot 17-controls
k DPAD_UP 0.6; k DPAD_RIGHT 0.3; k DPAD_RIGHT 0.6; shot 18-seek-preview
sleep 2; k DPAD_CENTER 1; k DPAD_DOWN 0.6; k DPAD_DOWN 2.5; shot 19-related
hold 23 1500;                               shot 20-menu
k BACK 1; k BACK 1; k BACK 1.5;             shot 21-back-home
