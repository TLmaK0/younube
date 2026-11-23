# youtubenoadds

## Objective

**An ad-free, YouTube-style web client for one household.** It searches, plays, browses channels,
reads comments and keeps local subscriptions, history and playlists — with the look and colours of
YouTube (dark and light) and **no adverts, no sponsored results, no promoted shelves, ever**.

The product is called **Clearplay** on screen. It copies YouTube's layout, palette and typography,
but **never YouTube's name, logo or icons as brand marks**: the logo is our own and the icons are
Material Symbols (Apache-2.0). A page that could be mistaken for YouTube itself is a defect.

## Scope

**In:** home feed, search with suggestions and filters, the watch page (player with quality
selection, description, comments, related videos, autoplay), channel pages with tabs, shorts,
playlists, and local-only subscriptions, history, watch-later and liked videos. Dark and light
theme. Spanish and English UI. **Android TV** (the owner, 2026-11-22: *«asegúrate que está para
android tv»*): a 10-foot interface at `/tv` driven only by the D-pad, OK, Back and the media keys
(left rail, rows of big cards, spatial focus, an on-screen keyboard), which `/` opens on a TV user
agent; and an installable **Android TV app that works on its own** (`android/`, issue #54; the owner,
2026-11-23: *«la app tiene que funcionar en la tele»*), no server involved.

**Out on purpose:** Google sign-in, uploading, live chat, monetisation of any kind, a public
deployment. 🔴 **What is out of scope is NOT a gap and is never counted as one.**

## Stack

- **Node 22 + TypeScript (strict)**, npm workspaces: `server/` and `web/`.
- **server/** — Fastify. Metadata (search, channels, comments, suggestions, related) through
  `youtubei.js` (InnerTube). **Stream URLs through `yt-dlp`**, because InnerTube's own adaptive
  URLs answer 403 without a PO token (measured) while yt-dlp's HLS master manifest plays with
  audio and every quality. googlevideo URLs are locked to the server's IP, so **every media byte is
  proxied** by `/api/proxy` and HLS manifests are rewritten to point at it.
- **yt-dlp is installed by the app, into the app**: `npm run setup` creates `server/.venv`. Never
  the host: no `sudo`, nothing under `/usr`, `/etc` or `/opt`, no symlink (skill `host-tools`).
- **Local state** (subscriptions, history, playlists, likes) is one JSON file in
  `~/.youtubenoadds/state.json`, written atomically.
- **web/** — React 18 + Vite + react-router, `hls.js` for playback. All visible text comes from
  `web/src/i18n/` (skill `ui-texts-and-failures`); failures render a reason code, never nothing.
- **android/** — the Android TV app, **YouTube NoAds** (`com.youtubenoadds.tv`), standalone: Java,
  Leanback, NewPipeExtractor (JitPack) for metadata and stream URLs, Media3 ExoPlayer playing the
  stream's HLS master (fallback: video-only + audio merged), library in SharedPreferences on the TV.
  `./gradlew assembleDebug` builds it. The owner never asked for the name «Clearplay»: the app does
  not use it.
- **web/src/tv/** — the TV interface under `/tv`: its own layout and CSS (`styles/tv*.css`, 1rem =
  16px of a 1920px screen). Focus moves by geometry (`web/src/lib/spatial.ts`, pure and
  unit-tested); the Android TV app injects `window.Clearplay` and may call `window.clearplayBack()`,
  which answers `false` at the TV home so the app can close.

## Entry points and commands

| Command | What it is |
|---|---|
| `npm ci && npm run setup` | install dependencies and the project-local yt-dlp |
| `npm run dev` | API on :8091 and Vite on :5173 (proxied to the API) |
| `npm run build && npm start` | production build served by the API on **:8091** |
| `npm run gates` | **the real gate**: lint (complexity ≤ 5, files < 150 lines, functions < 20 lines), format, typecheck, unit tests with coverage ≥ 90 % |
| `npm run test:integration` | Gherkin features (`server/features/*.feature`): the real app against **recorded** YouTube (`UPSTREAM=replay`) |
| `npm run test:e2e` | Playwright against the built app, which answers from **recorded** YouTube (`UPSTREAM=replay`) |
| `npm run test:live` | the Gherkin features against the **live** YouTube. By hand only, never in CI |
| `npm run record` | re-records `server/fixtures/upstream` by running integration and e2e with `UPSTREAM=record` against the live YouTube. By hand only, never in CI |
| `npm run capture -- <url> <dir>` | screenshots of every page (dark, light, 390px) for visual parity checks |
| `npm run tv:apk -- <TV IP>` | downloads the Android TV app (built by CI, release `tv-latest`) to `TV_APK` and installs it on the TV over ADB |

## Quality gates

All in CI (`.github/workflows/checks.yml`) on every pull request. `defaults.run.shell: bash` so a
pipe never eats a verdict.

| Gate | Tool | Limit |
|---|---|---|
| Cyclomatic complexity | eslint `complexity` | ≤ 5 |
| Lines per file | eslint `max-lines` | < 150 |
| Lines per function | eslint `max-lines-per-function` | < 20 |
| Types | `tsc --noEmit`, `strict` | 0 errors |
| Format | prettier `--check` | clean |
| Coverage | vitest v8 `thresholds` | ≥ 90 % (lines, functions, branches, statements) |

📌 **Coverage scope, said out loud:** it measures every `.ts` module of `server/src` and
`web/src/lib`. React components (`.tsx`) are measured by the Playwright suite instead of by line
coverage, because their behaviour is what a browser sees.

🔴 **Integration means the real app against RECORDED YouTube** (the owner, 2026-11-23: *«las
pruebas de ci, no se hacen contra real, se hace contra servicios mockeados para que no haya fallos
intermitentes»*, issue #49). `server/features/` and `web/e2e/` run the real app (Fastify routes,
youtubei.js parsing, our mappers, the HLS rewrite and the proxy); only the network edge is
replayed, by the app's own seam `server/src/upstream/`, which every outbound request goes through
(youtubei.js's `fetch`, the media `fetcher`, yt-dlp). `UPSTREAM=live` (the default, production),
`record` or `replay`; the recordings and their `MANIFEST.md` (where and when captured) live in
`server/fixtures/upstream/`. Replay never falls through to the network: an unrecorded request
**fails, naming its key**, and in CI YouTube's hosts are blocked in `/etc/hosts`. A recorded video
**plays**; `jNQXAC9IVRw` is the recorded walled one (`bot_check`). `vi.mock`, `vi.spyOn` and fakes
injected by a test stay banned under `server/features` by eslint: the replay is the app's seam, not
a test double. A step never skips. Unit tests run on recorded fixtures whose header says where and
when they were captured.

🔑 **The gate is the exit code, not the summary.** Load `quality-gates` before saying anything
passes.

## Hard rule: the OWNER opens the issues, and the OWNER labels them

Nobody opens an issue without asking first, and nobody labels one either. This has to be reflected
in the documentation of every repo (2026-09-15).

| Action | Who |
|---|---|
| **Open an issue** | **The Operator — and for THIS project he authorised this project's session in writing**, literally: *«utiliza las issues de github para la gestión de las features»* and *«ves creando issues y solucionalos»* |
| **Add or remove a label** | **The Operator.** The label IS the authorisation |
| **Order and work the open issues** | **This project's session**, without asking. A label means *"this one first"*; its absence is NOT a brake |
| **Money, credentials, deleting, opening a new front, going public, production** | **The Operator** |

- A measured defect outside the issue being worked is **written as a comment on the issue it
  belongs to and said to the owner in one line**.
- **Why the rule exists**: an issue opened by whoever is going to fix it skips the only point where
  the product owner decides WHAT gets worked on. Here he delegated that decision for features of
  this product; anything else (a new front, money, going public) is still his.

## This project is run by its OWN session

One session owns this project end to end: measuring, ordering the work, implementing, delivering.
There is no manager. What belongs to the owner is said to him, and work carries on with whatever
does not depend on it.

## The state lives in GitHub, not in this file

**Open issues are the state; closed ones are the history.** No `PLAN.md`, `TODO.md` or status
section here. The plan of a task is pasted into its issue. On start: `gh issue list --state open`,
and re-measure before touching anything.

## What is written goes in ENGLISH

Issues, comments, PRs, commit messages and docs: English. The conversation with the owner: Spanish.

## Delivery

To `main` **only by PR with green CI**, merged as a real fast-forward (`git push origin
<branch>:main`), never `gh pr merge`, never `--force` on `main`, never `[skip ci]`. Each issue in
its own worktree: `git worktree add .claude/worktrees/<branch> -b <branch> origin/main`. Load
`delivering-a-branch` before opening or merging a PR.

## Skills are this house's method

They live in `~/.claude/skills` and **superpowers** is active at user level. Load them BEFORE acting.

| You are about to… | Skill |
|---|---|
| decide where to record something, open an issue, pick up work after a restart | `github-is-the-state` |
| turn an idea or a bug into work, draft a closing criterion | `designing-into-issues` |
| run or interpret a gate, or claim something passes | `quality-gates` |
| write tests or fixtures | `bdd-integration-first` |
| write an assertion, or interpret a green, a zero or a "does not reproduce" | `rules-of-evidence` |
| open a PR, merge | `delivering-a-branch` |
| create, archive or **delete** a repo, a package or an image | `managing-repos` |
| install anything on this machine, sudo, symlinks, dependencies | `host-tools` |
| touch user-visible text or render a failure | `ui-texts-and-failures` |
