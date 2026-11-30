<img src="desktop/icon.png" width="96" alt="App icon: a play button made of channel rows, the selected row in red">

# IPTV for the Samsung TV

A small Tizen web app that plays your Xtream Codes IPTV subscription on the living-room TV
(UA65AU7000, 2021, Tizen 6.0). Live channels play behind the list as you browse, with logos, groups, search,
favorites, a now/next guide and catch-up when the provider has them. Movies and series have posters and details.
The menus are in English or Arabic.

Your server, username and password are typed on the TV the first time it opens and are kept only
on the TV. They are not in this folder or in git.

![Live: the channel you rest on plays behind the list, with its guide](docs/screenshots/live.jpg)

| Movies | Episodes | Arabic menus |
|---|---|---|
| ![Movies: 2 rows of posters under the focused movie's details](docs/screenshots/movies.jpg) | ![Series: episodes of a season, resume bar on the last one watched](docs/screenshots/series.jpg) | ![Live tab in Arabic, mirrored right to left](docs/screenshots/arabic.jpg) |

![Player controls: skipping ahead previews where you will land on the seek bar](docs/screenshots/player.jpg)

The screenshots come from the browser dev mode with the fake provider in `dev/`, so the channels, posters and
guide are placeholders. The video is Big Buck Bunny (© Blender Foundation, CC BY 3.0).

## Using it on the TV

The menus switch between English and Arabic in **Settings → Language**, or on the sign-in screen.

| Where | Key | Does |
|---|---|---|
| Top bar | ◀ ▶, OK | pick a tab (Live, Movies, Series, Settings) or the search box |
| Search box | OK, type, Done | searches the current tab: all channels, all movies or all series |
| Live list | ▲ ▼ | move. The channel you rest on starts playing behind the list after about 1 s |
| Live list | OK | full screen on the same stream |
| Live list | ▶ | Favorite, Catch-up (when the channel has it) |
| Live list, groups | CH+ / CH− | page up / down |
| Full-screen live | CH± or ▲ | change channel |
| Full-screen live | OK or ▼ | controls: previous channel, stop, next channel, favorite. ◀ ▶ choose, OK presses, Back hides them. If the channel failed, OK tries it again |
| Anywhere | number keys | type a channel number: it opens after 1.5 s, or at once with OK. Back cancels |
| Anywhere | 0 alone | back to the channel you watched before |
| Full-screen live | Back | back to the list, keeps playing |
| Movies, Series | ▲ ▼ ◀ ▶ | move in the poster grid (2 rows of 9, episodes 2 rows of 5). ▲ from the top row goes to the categories |
| Movie, episode | ⏯ | play or pause |
| Movie, episode | ◀ ▶ or ⏪ ⏩ | skip 15 s. Presses add up (15 s each, 30 s from the 5th, 1 min from the 9th) and holding the key does the same; the seek bar shows where you will land, and the film jumps once you stop pressing. Back before that cancels |
| Movie, episode | OK or ▼ | controls: seek bar, −15 s, play/pause, +15 s, stop, previous/next episode, audio and subtitles. ◀ ▶ choose, OK presses, ▲ goes to the seek bar, Back hides them |
| Top bar | Back | press it twice to exit |

**Recently watched** comes first in Live, Movies and Series, and each tab opens on it once it has something in it. It keeps the last 20 of each. Movies and episodes resume where you stopped, shown by a bar on the poster. Anything watched past 95 % starts over next time. A live channel only counts once you watch it full screen, so passing previews don't fill the list. All of this is saved only on the TV.

When an episode ends, the next one starts by itself. A live channel that drops or fails reconnects by itself up to
three times. When the TV starts with Wi-Fi still coming up, the app retries before asking you to sign in, and a
failed **Reload lists** keeps the lists you have.

## Rebuild and reinstall

Needs: the laptop and the TV on the home network, Tizen Studio CLI in `~/tizen-studio`, and the
certificate profile `iptv` (in `~/SamsungCertificate/iptv`).

1. TV Developer Mode must be on with this laptop's IP as host: on the TV open **Apps**, press
   **1 2 3 4 5**, turn Developer Mode **On**, enter the laptop's IP, then restart the TV.
   If the laptop's IP changes, do this again.
2. From this folder:

   ```bash
   bash build.sh
   ```

   It runs the tests, packages `app/` into a signed `IPTV.wgt`, installs it on the TV and starts it.
   The TV's IP defaults to `192.168.1.6`. For another: `TV=<tv-ip> bash build.sh`.

Reinstalling keeps your login and favorites on the TV. The TV keeps its own copy of the home-bar icon, so after
changing `app/icon.png`, raise `version` in `app/config.xml` too, or the old icon stays.

## On the laptop

The same app also runs in its own window on Ubuntu, through Electron. Once:

```bash
bash desktop/install.sh          # Electron in ~/.local/share/iptv-desktop, and IPTV in the app menu
sudo bash desktop/apparmor.sh    # Ubuntu 23.10+ only: lets Electron use its sandbox, like Ubuntu's rule for Chrome
```

Then open **IPTV** from the app menu and sign in. The login stays only in this laptop's app data
(`~/.config/IPTV`). The keyboard is the remote (see below), F11 is full screen, and Back twice closes the window.
With the mouse, a click selects and a second click opens or plays. Tabs, groups and categories open on the first
click. Right-click is Back, the wheel scrolls the list or grid under the pointer, and the key hints at the bottom
can be clicked. In full screen, moving the mouse shows the player controls: click a button or a point on the seek bar,
or click the picture to pause.
If your subscription allows one connection at a time, the TV and the laptop can't play at once.
To use another Electron version, change it in `desktop/package.json` and run `install.sh` again.

## Certificate: re-sign over time

The app is installed as a developer app, signed with your Samsung certificate. It only installs on
the TV whose device ID is in the distributor certificate.

- Both the author and distributor certificates **expire on 30 Nov 2027**. After that a fresh install
  fails, and the installed app may stop opening. Before then: open the Certificate Manager
  (`~/tizen-studio/tools/certificate-manager/certificate-manager`), create a new Samsung TV profile
  named `iptv` (sign in with your Samsung account again), then run `bash build.sh`.
- **Back up `~/SamsungCertificate/iptv`** and remember its password. An update must be signed with the
  same author certificate. If it is lost, uninstall the app from the TV first, then install with the new one.
- A TV firmware update or factory reset can turn Developer Mode off or remove the app. Repeat step 1 and
  `bash build.sh`.
- A new TV needs its device ID added to a new distributor certificate.

## If something doesn't work

- **"Could not connect" or channels/guide won't load:** if your network has an ad blocker such as
  Pi-hole, its blocklists can block IPTV or EPG domains. Look in its query log for the provider's domain and
  allow it.
- **"Cannot play this (no response…)"** after 20 s: the stream is down or uses a format the TV can't play.
  Try another channel. Settings → Reload lists if the provider changed things.
- The TV is on Wi-Fi. If streams stutter, a cable or the 5 GHz band helps more than any app setting.

## Developing on the laptop

```bash
python3 dev/mock_xtream.py     # fake provider + the app at http://localhost:8090 (login: localhost:8090, demo / demo)
node dev/test.js               # helper tests
```

In the browser and the laptop window the keyboard is the remote: arrows, Enter, Esc/Backspace = Back, PgUp/PgDn = CH±,
Space = play/pause, digits. The browser uses hls.js. The TV uses Samsung's AVPlay.
To test on the TV against the fake provider, log in with server `<laptop-ip>:8090`, then clear it via
Settings → Change login.

Files: `app/` is everything that goes on the TV (`lib.js` URL helpers, `app.js` UI/keys/player).
`desktop/` is the laptop window. `app/vendor/` is hls.js 1.5.20 (Apache-2.0) for the browser and laptop, left out
of the TV package. `dev/` holds tests and the fake provider: Movie 1 has two audio tracks and eight subtitles, and every
17th channel is dead on purpose. `docs/` holds the screenshots and `icon.svg`, the source of both app icons, and
`docs/superpowers/` the design and plans.
Code: MIT License, see `LICENSE`. Fonts: IBM Plex, under the SIL Open Font License 1.1.
