# YouNube for TV — Android TV, Apple TV and webOS (#73, #82)

One codebase for Android TV, Apple TV and webOS: `react-native-tvos`, `youtubei.js` for YouTube, HLS for every stream.

- `src/youtube.ts` — the shared core: TV-client pages (port of the former Java app's `Surface`/`Cards`), menus, the account's actions, TV-code login, the stream (HLS from the Vision Pro client), storyboards.
- `App.tsx`, `src/Page.tsx`, `src/Player.tsx`, `src/Search.tsx`, `src/Settings.tsx`… — the screens, sized from `art/reference` (1280x720) and scaled.
- `src/Icon.tsx` — generated from the former Java app's vector icons.
- `src/polyfills.js` — what youtubei.js needs that Hermes lacks.

Android TV: `cd android && ./gradlew assembleRelease`. It is `com.younube.tv`, signed with YouNube's key when `~/.younube/signing.env` is sourced first (then it installs over the YouNube CI published), else with the machine's debug key.
Apple TV: on a Mac, `npm ci && cd ios && pod install`, then `xcodebuild -workspace YouNube.xcworkspace -scheme YouNube -sdk appletvsimulator …`; `simctl launch … -play <videoId>` opens a video straight away.

webOS: `scripts/webos-package.sh` → `dist-webos/app` and an `.ipk`. Simulator (webOS TV 26 for Linux, LG's licence): register `dist-webos/service` under `internal.jsServices` of `~/.config/webos-simulator/webos-tv-simulator-26.json`, then run the AppImage with the app path **first**: `…AppImage "$PWD/dist-webos/app" "{}" --ozone-platform=x11 --no-sandbox --remote-debugging-port=9333`. Its window doesn't capture; use the debug port (Page.captureScreenshot, Input.dispatchKeyEvent). Desktop browser: `npx vite build && node scripts/web-serve.mjs`.

What differs per platform is in `*.web.ts(x)` next to the shared file: `tv` (remote keys, BACK, focus moves on web), `Video` (react-native-video / `<video>` + hls.js), `net` (webOS: YouTube through the app's JS service, no CORS), `launch` (test hook).
