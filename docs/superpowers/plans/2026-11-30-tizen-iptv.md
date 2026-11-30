# Tizen IPTV Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Tizen web app that plays the user's Xtream Codes subscription on a 2021 Samsung TV.

**Architecture:** `app/` is the packaged app (plain JS, no build). `lib.js` holds pure helpers (tested in node),
`app.js` the UI, input and player adapter. `dev/mock_xtream.py` fakes a provider for browser and TV tests.

**Tech Stack:** Tizen web app, `webapis.avplay`, `tizen.tvinputdevice`, hls.js (browser only), Python 3 stdlib, node `assert`.

**Spec:** `docs/superpowers/specs/2026-11-30-tizen-iptv-design.md`

## Global Constraints
- JS must run on Chromium 76: no `?.`, `??`, `replaceAll`, flex `gap`, `aspect-ratio`.
- Credentials never logged, shown, committed, or put in error messages.
- Everything reachable with arrows, OK and Back only.
- Package only `app/`; no git or dev files in the `.wgt`.

## Review Focus
- Server typed without `http://`, with trailing `/` or with `/player_api.php` → still works (`normServer` test).
- Arabic EPG titles (base64 UTF-8) → shown correctly, not mojibake (`b64` test).
- 10k+ channels → list stays responsive (only visible rows rendered; check in browser with mock 3000 channels).
- Wrong password / server down → clear message, back to login, no URL shown.
- Channel number typed that doesn't exist → nothing happens, banner clears.

---

### Task 1: Pure helpers + mock provider
**Files:** Create `app/lib.js`, `dev/test.js`, `dev/mock_xtream.py`
**Produces (lib.js, also `module.exports` in node):**
- `normServer(s: string) -> string` — `"host:8080/"` → `"http://host:8080"`, strips path.
- `b64(s: string) -> string` — base64 → UTF-8 text.
- `apiUrl(acc, action, params) -> string`; `acc = {server, user, pass}`.
- `liveUrl(acc, id, ext)`, `vodUrl(acc, id, ext)`, `episodeUrl(acc, id, ext)`.
- `timeshiftUrl(acc, streamId, startStr "YYYY-MM-DD HH:MM:SS", minutes)` → `.../timeshift/u/p/60/2026-11-30:20-00/5.ts`.
- `windowStart(focus, count, rows) -> int` — first row to render so focus stays visible.
- [ ] Tests in `dev/test.js` asserting the examples above; `node dev/test.js` prints `ok`.
- [ ] `python3 dev/mock_xtream.py` serves `app/` + `player_api.php` (auth, live/vod/series categories+streams,
      `get_series_info`, `get_short_epg`, `get_simple_data_table`) and 302s stream paths to public test streams.
      No CORS headers, no request logging. 3000 live channels in fixtures.
- [ ] Commit.

### Task 2: App shell, login, live, player
**Files:** Create `app/config.xml`, `app/index.html`, `app/style.css`, `app/app.js`, `app/icon.png`
- [ ] Login screen → `player_api.php` auth check → save to `localStorage.acc`.
- [ ] Live: groups column (Favorites, All, provider groups), channel column (virtual list), details column.
- [ ] Player adapter `{play(url), stop(), seek(ms), toggle()}`: AVPlay on TV, `<video>`+hls.js in browser.
- [ ] Fullscreen keys: Back, CH±/Up/Down zap, digits (1.5 s) jump by `num`, OK shows banner.
- [ ] Browser check against mock: login, browse, play, zap. Commit.

### Task 3: Search, favorites, EPG, VOD, series, catch-up, settings
**Files:** Modify `app/app.js`, `app/style.css`
- [ ] Search input at top of channel column filters by name.
- [ ] Details buttons: Play, ☆ Favorite (stored ids in `localStorage.favs`), Catch-up (if `tv_archive`).
- [ ] Now/next via `get_short_epg`, debounced, cached 5 min.
- [ ] Movies and Series tabs, categories loaded on demand; series → episodes drill-down; VOD seek ±30 s, pause.
- [ ] Settings: account expiry, change login, reload.
- [ ] Browser check of each against mock. Commit.

### Task 4: Package, install, README
**Files:** Create `build.sh`, `README.md`, `.gitignore`
- [ ] `./build.sh` → `tizen package` with the Samsung profile, `sdb connect 192.168.1.6`, `tizen install`.
- [ ] TV run with mock provider (laptop IP), then user enters real subscription.
- [ ] README: rebuild/reinstall, certificate expiry and re-signing, back up the author cert. Commit.
