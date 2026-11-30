# Redesign — live behind glass (approved 2026-11-30)

Demo the user approved: https://claude.ai/artifact/GJRXPij3fv4uVhXRLVqN4M (private).

## Why
The first version worked but looked generic. Search existed only for live channels. There were no
channel logos, no posters and no live preview.

## Direction
- **Product:** a living-room TV app for one household's own IPTV, with Arabic and international channels, movies and series.
- **Character:** calm, readable from the sofa, quietly warm.
- **World:** an evening living room lit by the TV, plus broadcast conventions (channel numbers, on-air light, schedule times).
- **Moments:** the live picture behind the panel, and the posters and backdrop art.
- **Signature:** on-air red is the only accent (the live dot and the "now" line). Numbers and times are set in IBM Plex Mono, like a receiver display.

## Decisions (user)
- Look: "live behind glass". The focused channel plays full screen behind a graphite scrim on the left.
- Preview starts about 1 s after focus rests on a channel, with sound. OK goes full screen on the same stream.
- Movies and series use rich details: a backdrop, title, year, rating, genre, runtime and plot, plus a poster rail.
- Search lives inside each tab and covers the whole tab (live, movies or series).
- Menus are English or Arabic (RTL), switched in Settings and on the login screen.
- IBM Plex Sans, Sans Arabic and Mono are bundled in `app/fonts/` (OFL).

## Constraints
- Chromium 76: no `?.`, `??`, `replaceAll`, flex `gap`, or `inset-inline-*`. Use `margin-inline-*` and explicit left/right with `[dir=rtl]` overrides.
- The AVPlay plane sits under the web layer, so the page must stay transparent wherever video shows.
- Credentials never appear in logs, on screen or in git.
- Real logos and posters come from provider URLs. Broken or missing images fall back to an initials tile or a plain surface.

## How
- Static skeleton: `#bg` (backdrop), `#scrim`, `#ui` (top bar, `#screen`, hints), `#osd` (full screen), login.
- Zones: tabs (a cursor, so OK or Down enters the tab, and the search field is the last stop), groups or cats, items, opts, search, player.
- Live keeps one stream. Leaving the Live tab stops it, and the preview restarts on return.
- EPG covers the visible rows, debounced and cached for 5 minutes. Movie details come from `get_vod_info` on focus, debounced and cached.
- Searching movies or series loads the whole catalogue once, keeping slim fields only.
- In RTL, Left and Right swap for navigation, but not for seeking.

## Non-goals
A grid guide, parental PIN, M3U, and a separate episode-details page.
