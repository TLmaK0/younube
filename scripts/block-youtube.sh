#!/usr/bin/env bash
# CI only, on the disposable GitHub runner (issue #49): every YouTube host the app talks to resolves
# to nothing, so a test that would reach the live YouTube cannot, instead of merely not doing so.
# NEVER run this on a machine you keep: it writes /etc/hosts with sudo.
set -euo pipefail
hosts=(www.youtube.com youtube.com m.youtube.com youtubei.googleapis.com i.ytimg.com i9.ytimg.com
  yt3.ggpht.com yt3.googleusercontent.com suggestqueries-clients6.youtube.com)
# plus every googlevideo host the recordings name (manifest.* and the rr*--- media hosts)
mapfile -t media < <(ls server/fixtures/upstream/recordings | grep 'googlevideo\.com$')
for h in "${hosts[@]}" "${media[@]}"; do printf '0.0.0.0 %s\n:: %s\n' "$h" "$h"; done | sudo tee -a /etc/hosts >/dev/null
for h in www.youtube.com i.ytimg.com "${media[0]}"; do
  if curl -sS --max-time 5 -o /dev/null "https://$h/"; then echo "$h is still reachable" >&2; exit 1; fi
done
echo "blocked ${#hosts[@]} YouTube hosts and ${#media[@]} googlevideo hosts"
