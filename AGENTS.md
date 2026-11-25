# youtubenoadds

## Objective

**YouTube on the household's Android TV, without adverts.** An Android TV app, **YouNube**
(`com.younube.tv`), that talks to YouTube itself from the TV (the owner, 2026-11-23: *«la app
tiene que funcionar en la tele»*): home, search, channels, the player, subscriptions, history and
watch later — **no adverts, no sponsored results, no promoted shelves, ever** — and it has to look
and behave like YouTube's own Android TV app, **checked against reference screenshots of that app**
(the owner, 2026-11-23, issue #59).

The owner never asked for the name «Clearplay»: it is not used.

## Scope

**In:** everything YouTube's Android TV app offers to watch: home, search with suggestions and
voice, the player (quality, subtitles, speed, resume, autoplay), channels, subscriptions, history,
watch later, playlists, previews of the focused video, and **signing in with a Google account**
(issue #56). **Out on purpose:** uploading, live chat, monetisation of any kind.
🔴 **What is out of scope is NOT a gap and is never counted as one.**

The web client and its Node server were removed (issue #61, the owner: *«bórralo todo»*); their
history is in git.

## Stack

- **tv/** — React Native for TV (`react-native-tvos` 0.83, TypeScript): one codebase for Android
  TV, Apple TV (tvOS) and LG webOS (through react-native-web). Per-platform code only in
  `*.web.ts(x)` next to the shared file. The Java Android app it replaced (#82) is in git history.
- **youtubei.js** for YouTube: the TV client's pages (`tv/src/youtube.ts` parses them), search,
  menus, the account's actions, the TV-code login. Streams: HLS from YouTube's Vision Pro client
  (every video and live, up to 4K, no PO token).
- **Players:** react-native-video (ExoPlayer on Android TV, AVPlayer on Apple TV); `<video>` +
  hls.js on webOS. On webOS YouTube is reached through the app's JS service (no CORS).
- **Settings** on the device (AsyncStorage). The library is the account's (YouTube's).

## Entry points and commands

| Command | What it is |
|---|---|
| `cd tv && npm ci --legacy-peer-deps && cd android && ./gradlew assembleRelease` | builds the Android TV APK |
| `cd tv && npx tsc --noEmit -p .` | type check |
| `tv/scripts/webos-package.sh` | builds the webOS app and its `.ipk` |
| `scripts/tv-apk.sh <TV IP>` | downloads the APK CI published (release `tv-latest`) and installs it on the TV over ADB |
| `scripts/verify-tv-apk.sh <apk>` | checks the APK lists on an Android TV home row (leanback launcher, banner) |

## Checking a change

CI (`.github/workflows/checks.yml`) builds the APK and verifies it, and checks types and the webOS
build, on every pull request. **A screen is checked by a screenshot of it next to the same screen
of YouTube's own TV app** (`art/reference/`), never by what was expected (issue #59). The
living-room TV (`adb connect <ip>:5555`) is used by the household: **look at what is in the
foreground before touching it, and never interrupt someone watching**. The places to walk the app:
the Android TV emulator (AVD `younube_tv`: Google TV API 30, 720p, like the TV; needs KVM, not
VirtualBox, loaded) with `tv/scripts/android-walk.sh <serial> <out-dir>`; the Apple TV simulator on
the owner's Mac over SSH; LG's webOS TV simulator. How for each: `tv/README.md`. `input keyevent`
only taps, so `scripts/tv-holdkey.sh <serial> LEFT <ms>` holds a key with real repeats (issue #70).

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
| write an assertion, or interpret a green, a zero or a "does not reproduce" | `rules-of-evidence` |
| open a PR, merge | `delivering-a-branch` |
| create, archive or **delete** a repo, a package or an image | `managing-repos` |
| install anything on this machine, sudo, symlinks, dependencies | `host-tools` |
| touch user-visible text or render a failure | `ui-texts-and-failures` |
