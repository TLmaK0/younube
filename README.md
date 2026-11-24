# youtubenoadds — YouNube for Android TV

**Watch YouTube on the TV without a single advert.** An Android TV app that talks to YouTube
directly from the TV: no computer, no server, no Google account needed.

## What it has

**Inicio** (seguir viendo, recomendado para ti, novedades de tus suscripciones, en directo, música,
videojuegos, noticias, deportes, películas y series, podcasts), **Suscripciones**, **Biblioteca**
(ver más tarde, historial), **Ajustes** (calidad, reproducción automática, borrar historial),
**búsqueda** con teclado o voz y sugerencias, **canales** con suscribirse, y el **reproductor**
(calidad, subtítulos, velocidad, continúa donde lo dejaste, sigue con el siguiente vídeo
relacionado). Mantén pulsado OK sobre un vídeo o canal para más opciones.

## Status

The real status is the open issues: `gh issue list --state open`.

## Prototype: one codebase for Android TV, Apple TV and webOS

`proto/` is a React Native for TV (`react-native-tvos`) version of YouNube, the same screens on the three systems (issue #73). How to build and run it on each: `proto/README.md`.

## Install, en español

1. En la tele: *Ajustes → Preferencias del dispositivo → Información → Compilación* (pulsa OK 7
   veces) y luego *Opciones para desarrolladores → Depuración por USB/red*: activada.
2. En un ordenador con `gh` y `adb`: `scripts/tv-apk.sh <IP-de-la-tele>` descarga la última app que
   publicó CI y la instala. La primera vez la tele pregunta si permite la depuración: **Permitir**.
3. Abre **YouNube** desde la fila de apps. Para actualizar, repite el paso 2.

## Build

`cd android && ./gradlew assembleDebug` (JDK 17 and the Android SDK). The APK is
`android/app/build/outputs/apk/debug/app-debug.apk`.

How it is built: the CI job `android` builds `assembleDebug` on every pull request and checks the
APK with `aapt2 dump badging` (leanback launcher and banner present); every push to `main` that
touches `android/` publishes it to the release `tv-latest`. All APKs are signed with the same
committed debug key (`android/debug.keystore`), so each one installs over the previous and keeps
the library. The logo is `android/art/logo.svg`.
