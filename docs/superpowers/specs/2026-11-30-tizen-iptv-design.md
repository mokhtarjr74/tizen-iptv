# Tizen IPTV app — design (approved 2026-11-30)

## Why
Watch the user's own paid Xtream Codes IPTV subscription on their Samsung TV
(UA65AU7000, 2021, Tizen 6.0, Chromium 76 engine) with the remote, without a
third-party app.

## Goals
- First-run screen: Xtream server, username, password. Stored only in the TV's `localStorage`.
- Live: groups, channels, search by name, favorites group, now/next EPG, fullscreen play,
  CH+/CH-, Up/Down zapping, number-key entry.
- Movies and Series (VOD) browse and play, with seek and pause.
- Catch-up on channels the provider archives (`tv_archive=1`).
- Big-screen focus UI, fully usable with the D-pad (the 2021 remote may lack color keys).
- Browser dev mode (hls.js) against a fake Xtream server on the laptop.

## Non-goals
Parental PIN (user declined), full EPG grid, M3U playlists, recordings, multi-profile.

## Anti-goals
- Credentials in git, logs, on-screen errors or URLs shown to the user.
- A heavy framework or build step that slows the TV.

## Approaches considered
1. **Plain JS, no build step (picked).** Small, fast on the TV, nothing to compile.
2. A UI framework (React/Lightning). Adds a build and bundle weight for a handful of screens.
3. Fork an open-source Tizen player. Unknown code quality and licence; most need M3U or a backend.

## How
- `app/` is the whole packaged app: `config.xml`, `index.html`, `style.css`, `lib.js` (pure
  helpers, tested in node), `app.js` (UI, input, player).
- Player: `webapis.avplay` on TV, `<video>` + hls.js in the browser, behind one small adapter.
- Keys: `tizen.tvinputdevice.registerKey` for ChannelUp/Down, digits, media keys, colors.
- Data: live categories + all live streams loaded at login (needed for numbers and search);
  movies/series loaded per category on demand. Lists render only visible rows.
- EPG: `get_short_epg` (now/next) for the focused channel, cached. Catch-up: `get_simple_data_table`
  + `/timeshift/` URLs.
- JS limited to Chromium 76: no `?.`, `??`, `replaceAll`, flex `gap`.
- `dev/mock_xtream.py`: stdlib server with fake data that redirects streams to public test
  streams, and sends no CORS headers, so the TV run also proves cross-origin works.

## Left to the builder
Layout details, colors, exact key shortcuts beyond the D-pad.
