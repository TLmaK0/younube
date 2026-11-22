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

A TV cannot run Clearplay's server, so **the server runs on a computer of the same home network**
(left on while you watch) and the TV runs a small app, `android/`, that opens the server's TV
interface (`/tv`). The same APK also installs on Android phones.

**En español, paso a paso:**

1. En el ordenador: `npm run build && npm start` (deja la terminal abierta) y, en otra terminal,
   `npm run tv:apk` — descarga la última app de TV que publicó CI (necesita `gh` con sesión
   iniciada) y el servidor la sirve en `http://<IP-del-ordenador>:8091/clearplay-tv.apk`.
   La IP del ordenador la da `hostname -I` (Linux) o `ipconfig` (Windows), p. ej. `192.168.1.20`.
2. En la tele: instala **Downloader** (de AFTVnews) desde Google Play, ábrelo y escribe
   `http://192.168.1.20:8091/clearplay-tv.apk` (con la IP de tu ordenador). Acepta "instalar
   aplicaciones desconocidas" para Downloader cuando lo pida y pulsa **Instalar**.
   - Alternativa con cable de datos o depuración ADB activada en la tele:
     `adb connect 192.168.1.20` (IP de la tele) y `adb install -r clearplay-tv.apk`.
3. Abre **Clearplay** desde la fila de apps de la tele. La primera vez pide la dirección del
   servidor: escribe `http://192.168.1.20:8091` y pulsa **Conectar**. Se guarda; para cambiarla,
   usa los ajustes de la interfaz de TV.
4. Para actualizar: `npm run tv:apk` otra vez y repite el paso 2 (se instala encima, sin perder
   la dirección guardada).

Si la tele dice `unreachable`, el ordenador está apagado, el servidor no está arrancado o no
están en la misma red.

How it is built: the CI job `android` builds `assembleDebug` on every pull request and checks the
APK with `aapt2 dump badging` (leanback launcher and banner present); every push to `main` that
touches `android/` publishes it to the release `tv-latest`. The launcher icon and the banner are
rendered from our logo with `npm run tv:icons`. All APKs are signed with the same committed debug
key (`android/debug.keystore`), so each one installs over the previous.

## Quality gates

`npm run gates` — see [AGENTS.md](AGENTS.md#quality-gates).
