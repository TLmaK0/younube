# Recorded upstream (issue #49)

CI runs every integration feature and every e2e spec against these recordings, never against the
live YouTube. Written by `npm run record`; do not edit by hand.

- **Captured:** 2026-11-23T08:52Z, from git 6d17f59
- **From:** the project's own server: a datacenter IPv6, replaced in every recording by the documentation address 192.0.2.1 (issue #51). InnerTube session lang `es`, location `ES`.
- **Tools:** yt-dlp 2026.10.26, youtubei.js 18.3.0
- **Layout:** `recordings/<host>/<key id>.json.gz`, one answer each. `zcat` one to read its request
  key, status, headers and body. The key scheme is `server/src/upstream/key.ts`.
- **yt-dlp:** `recordings/yt-dlp/`, one per video id: its JSON, or the stderr it died with.
  `jNQXAC9IVRw` is recorded behind YouTube's sign-in wall ("confirm you're not a bot"), the
  walled video of the tests.
- **Media:** only `dQw4w9WgXcQ` plays. Its HLS master has every quality pointed at the smallest
  H.264 rendition and that rendition's audio, recorded whole (`server/src/upstream/pin.ts` says why).
- **`placeholder.png`:** in replay, the answer to an image nobody recorded (thumbnails are never
  compared pixel by pixel). Any other unrecorded request fails, naming its key.

| host | recordings | size |
|---|---|---|
| i.ytimg.com | 2 | 88K |
| manifest.googlevideo.com | 3 | 16K |
| rr2---sn-apaapm4g-apae.googlevideo.com | 77 | 3.5M |
| suggestqueries-clients6.youtube.com | 1 | 8.0K |
| www.youtube.com | 94 | 4.9M |
| yt-dlp | 13 | 84K |
| **total** | 190 | 8.5M |
