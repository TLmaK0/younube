# youtubenoadds — YouNube for the TV

**Watch YouTube on the TV without a single advert.** A TV app that talks to YouTube directly from
the TV: no computer, no server, no Google account needed. One codebase (`tv/`, React Native for TV)
for Android TV, Apple TV and LG webOS.

## What it has

The sections of YouTube's own TV app: **Inicio**, **Shorts**, **Suscripciones**, **Mi biblioteca**,
the topics (Videojuegos, Directo, Pódcasts, Música, Noticias, Deportes), **Buscar** (its keyboard and
suggestions) and **Configuración** (account, autoplay, previews, quality). Sign in with a TV code;
the **player** has the frame preview while seeking, accelerating seek, subscribe, like, save and
related videos. Hold OK on a card for its menu; resting on one plays a muted preview.

The library (subscriptions, history, watch later) is the Google account's. The former Java app kept
a local one on the TV when signed out; updating to this app leaves it behind (#82).

## Status

The real status is the open issues: `gh issue list --state open`.

## Install, en español

1. En la tele: *Ajustes → Preferencias del dispositivo → Información → Compilación* (pulsa OK 7
   veces) y luego *Opciones para desarrolladores → Depuración por USB/red*: activada.
2. En un ordenador con `gh` y `adb`: `scripts/tv-apk.sh <IP-de-la-tele>` descarga la última app que
   publicó CI y la instala. La primera vez la tele pregunta si permite la depuración: **Permitir**.
3. Abre **YouNube** desde la fila de apps. Para actualizar, repite el paso 2.

## Build

Android TV: `cd tv && npm ci --legacy-peer-deps && cd android && ./gradlew assembleRelease` (Node 22,
JDK 17, the Android SDK). The APK is `tv/android/app/build/outputs/apk/release/app-release.apk`.
Apple TV and webOS: `tv/README.md`.

How it is built: the CI job `android` builds the release APK on every pull request and checks it
with `aapt2 dump badging` (leanback launcher and banner present); `shared` checks the types and the
webOS build. Every push to `main` that touches `tv/` publishes the APK to the release `tv-latest`.
The published APKs are signed with YouNube's key, which is not in the repo: CI takes it from the
secrets `YOUNUBE_KEYSTORE_BASE64` and `YOUNUBE_KEYSTORE_PASSWORD`, and the owner's machine keeps it
in `~/.younube` (`source ~/.younube/signing.env` before a release build). Each APK installs over the
previous and keeps the sign-in; one built without the key signs with the machine's debug key and
does not install over the TV's. The logo is `art/logo.svg`.
