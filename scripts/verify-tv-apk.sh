#!/usr/bin/env bash
# Fails unless the APK is what an Android TV needs to list it in its home row (issue #26): a
# leanback launcher activity and a banner. Reads the APK itself with aapt2 dump badging.
# Usage: scripts/verify-tv-apk.sh <apk>   (needs ANDROID_HOME, as on GitHub's ubuntu runners)
set -euo pipefail

apk="$1"
tools="$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -n 1)"
badging="$("${tools}aapt2" dump badging "$apk")"
echo "$badging"

fail=0
check() {
  if grep -qE "$2" <<<"$badging"; then echo "ok: $1"; else echo "MISSING: $1" >&2; fail=1; fi
}
check 'package com.younube.tv' "^package: name='com\.younube\.tv'"
check 'leanback-launcher activity' "^leanback-launchable-activity: name='com\.younube\.MainActivity'"
check 'phone launcher activity' "^launchable-activity: name='com\.younube\.MainActivity'"
check 'banner' "^application: .*banner='[^']+'"
check 'INTERNET permission' "^uses-permission: name='android\.permission\.INTERNET'"
check 'leanback not required' "^ *uses-feature-not-required: name='android\.software\.leanback'"
exit "$fail"
