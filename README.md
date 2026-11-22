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
| `YT_COOKIES` | a cookies file from a Google account, passed to yt-dlp. YouTube asks datacenter connections to sign in before playing most videos; at home it is usually not needed |

`npm run capture -- http://localhost:8091 captures` photographs every page in dark, light and phone
width, to compare against YouTube.

## Quality gates

`npm run gates` — see [AGENTS.md](AGENTS.md#quality-gates).
