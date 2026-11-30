# Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Rebuild the TV UI as "live behind glass" with logos, posters, a live preview, per-tab search and Arabic menus.

**Architecture:** Keep `lib.js` (pure, tested) and the player, network and key plumbing in `app.js`. Replace the render layer and `style.css`, and add `fonts.css` and `app/fonts/`.

**Tech Stack:** Tizen web app, AVPlay, hls.js (browser only), node `assert`.

**Spec:** `docs/superpowers/specs/2026-11-30-tizen-iptv-redesign.md`

## Global Constraints
- Chromium 76 syntax and CSS (see spec). Credentials never logged or shown.
- D-pad only. Every screen is reachable with arrows, OK and Back.

## Review Focus
- An Arabic search with hamza or taa marbuta variants still finds the channel (`norm` test).
- 7k+ channels or a large VOD catalogue stays responsive: only visible rows render, and slim fields are kept.
- A missing or broken logo or poster URL shows the initials tile or a plain surface, never a broken-image icon.
- RTL: Left and Right move the right way, and the gradients and positions mirror.
- Leaving the Live tab stops audio, and coming back resumes the preview.

---

### Task 1: Helpers
**Files:** Modify `app/lib.js`, `dev/test.js`
- [ ] Tests first: `norm('الأخبار')==='الاخبار'`, `norm('قناة')===norm('قناه')`, `norm(' Cairo  SPORTS ')==='cairo sports'`;
      `progress(100,200,150)===50`, clamped to 0 and 100; `runtime({duration_secs:7680})==='2h 8m'`, `runtime({duration:'01:58:00'})==='1h 58m'`, `runtime({})===''`;
      `firstUrl(['a','b'])==='a'`, `firstUrl('x')==='x'`, `firstUrl(null)===''`.
- [ ] Implement, run `node dev/test.js` → `ok`, commit.

### Task 2: Fonts, skeleton, styles
**Files:** `app/fonts/*`, `app/fonts.css`, `app/index.html`, `app/style.css`
- [ ] Bundle fonts (done). Write the skeleton and graphite tokens from the demo, with an RTL mirror.

### Task 3: UI rewrite
**Files:** `app/app.js`, `dev/mock_xtream.py` (logos, posters, backdrops, vod_info)
- [ ] Live: groups, logo rows with now/next, an on-air card with options, a 1 s preview, OK for full screen, Back keeps playing.
- [ ] Movies and series: backdrop hero, category chips, poster rail, `get_vod_info` details, series episodes with seasons.
- [ ] Per-tab search (whole catalogue). Settings: language, account, change login, reload. Bilingual login.
- [ ] Browser walk-through against the mock in English and Arabic. Commit.

### Task 4: TV, review, README
- [ ] Install and test on the TV with the mock (preview, full screen, tab switch stops audio). Run the final review subagent. Fix, commit, and ask the user to confirm.
