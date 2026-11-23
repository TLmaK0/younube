#!/usr/bin/env bash
# Walks every screen of YouNube on an Android TV emulator and saves one screenshot per screen
# (issue #60), so a change is checked on a screen nobody is watching. With --reference it walks
# YouTube's own TV app too, for the side-by-side comparison of issue #59.
# Usage: scripts/tv-walkthrough.sh <out-dir> [apk] [--reference]
# Needs: KVM, the Android SDK (emulator, platform-tools) and an AVD named younube_tv
#   (system-images;android-30;google-tv;x86, device tv_720p: the living-room TV's 1280x720, 213 dpi).
set -euo pipefail

out="$1"; apk="${2:-android/app/build/outputs/apk/debug/app-debug.apk}"; reference="${3:-}"
sdk="${ANDROID_HOME:-$HOME/Android/Sdk}"
adb="$sdk/platform-tools/adb"
mkdir -p "$out"

serial="$($adb devices | awk '/^emulator-/{print $1; exit}')"
if [ -z "$serial" ]; then
  "$sdk/emulator/emulator" -avd younube_tv -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect \
    -no-snapshot-save > "$out/emulator.log" 2>&1 &
  for _ in $(seq 1 90); do
    serial="$($adb devices | awk '/^emulator-/{print $1; exit}')"
    [ -n "$serial" ] && [ "$($adb -s "$serial" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ] && break
    sleep 2
  done
fi
[ -n "$serial" ] || { echo "no emulator came up (see $out/emulator.log)" >&2; exit 1; }
a() { "$adb" -s "$serial" "$@"; }

keys() {  # keys UP DOWN LEFT RIGHT CENTER BACK HOME … (D-pad names), 0.4 s apart
  local cmds=""
  for k in "$@"; do
    case $k in UP|DOWN|LEFT|RIGHT|CENTER) k="DPAD_$k";; esac
    cmds="$cmds input keyevent KEYCODE_$k; sleep 0.4;"
  done
  a shell "$cmds"
}
shot() { a shell screencap -p /sdcard/walk.png; a pull -q /sdcard/walk.png "$out/$1.png"; echo "$out/$1.png"; }

a install -r "$apk" > /dev/null
a logcat -c
a shell am force-stop com.younube.tv
a shell am start -n com.younube.tv/.MainActivity > /dev/null
sleep 12;                                   shot 01-home
sleep 3;                                    shot 02-home-preview
keys BACK;               sleep 1;           shot 03-rail-open
keys UP;                 sleep 4;           shot 04-search
keys RIGHT RIGHT RIGHT RIGHT RIGHT CENTER;  sleep 3; shot 05-search-typing
keys DOWN DOWN DOWN DOWN DOWN; sleep 1;     shot 06-search-results
keys BACK;               sleep 1
for section in 07-shorts 08-subscriptions 09-library 10-gaming 11-live 12-podcasts 13-music 14-news 15-sports; do
  keys DOWN;             sleep 6; keys RIGHT; sleep 2; shot "$section"
  keys BACK;             sleep 1
  [ "$section" = 09-library ] && keys DOWN && sleep 0.5   # the rule between the two groups
done
keys DOWN;               sleep 4; keys RIGHT; sleep 2; shot 16-settings
keys BACK UP UP UP UP UP UP UP UP UP UP; sleep 4; keys RIGHT; sleep 2
keys CENTER;             sleep 10;           shot 17-player
keys CENTER;             sleep 1.5;          shot 18-player-controls
keys DOWN;               sleep 2;            shot 19-player-related
keys BACK;               sleep 1; keys LEFT LEFT LEFT LEFT CENTER; sleep 8; shot 20-channel
keys DOWN CENTER;        sleep 10;           shot 21-channel-video
keys BACK BACK BACK;     sleep 1

# Failures are part of the walk: a crash or a decoder error fails it.
if a logcat -d | grep -E "FATAL EXCEPTION|Decoder init failed" > "$out/errors.log"; then
  echo "errors during the walk: $out/errors.log" >&2; exit 1
fi

if [ "$reference" = "--reference" ]; then
  a shell monkey -p com.google.android.youtube.tv -c android.intent.category.LEANBACK_LAUNCHER 1 > /dev/null 2>&1
  sleep 20;                                 shot ref-01-home
  keys LEFT;             sleep 1;           shot ref-03-rail-open
  keys UP UP;            sleep 4; keys RIGHT; sleep 2; shot ref-04-search
  keys HOME
fi
echo "walk done: $(ls "$out"/*.png | wc -l) screenshots in $out"
