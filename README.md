# youtubenoadds — Clearplay

**Watch YouTube videos at home without a single advert**, in a page that looks and feels like
YouTube: same layout, same dark and light colours, same places for everything.

## What it does

Search, play in any quality, read comments, open channels and shorts, and keep your own
subscriptions, history, watch-later and liked videos — all stored on your own machine, no Google
account needed, no ads, no sponsored results.

## Status

The real status is the open issues: `gh issue list --state open`.

## Install and run

```bash
npm ci
npm run setup        # installs yt-dlp into server/.venv (nothing outside the repo)
npm run build
npm start            # http://localhost:8091
```

Optional settings, as environment variables of `npm start`:

| Variable | What it does |
|---|---|
| `PORT` | port to serve on (default 8091) |
| `STATE_FILE` | where subscriptions, history and lists are kept (default `~/.youtubenoadds/state.json`) |
| `TV_APK` | the Android TV app served at `/clearplay-tv.apk` (default `~/.youtubenoadds/clearplay-tv.apk`) |
| `YT_COOKIES` | a cookies file from a Google account, passed to yt-dlp. YouTube asks datacenter connections to sign in before playing most videos; at home it is usually not needed |

`npm run capture -- http://localhost:8091 captures` photographs every page in dark, light and phone
width, to compare against YouTube.

## Android TV

The TV app (`android/`, **YouTube NoAds**, `com.youtubenoadds.tv`) **works on its own: it talks to
YouTube directly from the TV, no computer or server needed** (issue #54). Metadata through
[NewPipeExtractor](https://github.com/TeamNewPipe/NewPipeExtractor), playback with Media3 ExoPlayer
from the video's HLS master (every quality, adaptive), the Leanback interface driven by the D-pad.
Subscriptions, history, positions and watch later are kept on the TV itself.

What it has: **Inicio** (seguir viendo, novedades de tus suscripciones, tendencias, música,
videojuegos, películas y series, en directo), **Suscripciones**, **Biblioteca** (ver más tarde,
historial), **Ajustes** (calidad, reproducción automática, borrar historial), **búsqueda** con
teclado o voz y sugerencias, **canales** con suscribirse, y el **reproductor** (calidad, subtítulos,
velocidad, continúa donde lo dejaste, sigue con el siguiente vídeo relacionado). Mantén pulsado OK
sobre un vídeo o canal para más opciones.

**Instalar, en español:**

1. En la tele: *Ajustes → Preferencias del dispositivo → Información → Compilación* (pulsa OK 7
   veces) y luego *Opciones para desarrolladores → Depuración por USB/red*: activada.
2. En un ordenador con `gh` y `adb`: `npm run tv:apk -- <IP-de-la-tele>` descarga la última app que
   publicó CI y la instala. La primera vez la tele pregunta si permite la depuración: **Permitir**.
3. Abre **YouTube NoAds** desde la fila de apps. Para actualizar, repite el paso 2.

To build it locally: `cd android && ./gradlew assembleDebug` (JDK 17 and the Android SDK).

How it is built: the CI job `android` builds `assembleDebug` on every pull request and checks the
APK with `aapt2 dump badging` (leanback launcher and banner present); every push to `main` that
touches `android/` publishes it to the release `tv-latest`. The launcher icon and the banner are
rendered from our logo with `npm run tv:icons`. All APKs are signed with the same committed debug
key (`android/debug.keystore`), so each one installs over the previous and keeps the library.

## Quality gates

`npm run gates` — see [AGENTS.md](AGENTS.md#quality-gates).
