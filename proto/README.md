# YouNube on React Native for TV — prototype (issue #73)

One codebase for Android TV, Apple TV and webOS: `react-native-tvos`, `youtubei.js` for YouTube, HLS for every stream.

- `src/youtube.ts` — the shared core: TV-client pages (port of the Android app's `Surface`/`Cards`), TV-code login, the stream (videos: iOS client HLS; live: Android client HLS).
- `src/Home.tsx`, `src/Player.tsx`, `src/Login.tsx` — the screens, sized from `android/art/reference` (1280x720) and scaled.
- `src/Icon.tsx` — generated from the Android app's vector icons.
- `src/polyfills.js` — what youtubei.js needs that Hermes lacks.

Android TV: `cd android && ./gradlew assembleRelease` → `com.younube.proto`, installs next to `com.younube.tv`.
Apple TV: on a Mac, `npm ci && cd ios && pod install`, then `xcodebuild -workspace YouNube.xcworkspace -scheme YouNube -sdk appletvsimulator …`; `simctl launch … -play <videoId>` opens a video straight away.
