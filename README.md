# IPTV for the Samsung TV

A small Tizen web app that plays your Xtream Codes IPTV subscription on the living-room TV
(UA65AU7000, 2021, Tizen 6.0). Live channels with groups, search, favorites, now/next guide,
catch-up, movies and series.

Your server, username and password are typed on the TV the first time it opens and are kept only
on the TV. They are not in this folder or in git.

## Using it on the TV

| Where | Key | Does |
|---|---|---|
| Lists | ▲ ▼ ◀ ▶, OK | move, open, play |
| Lists | CH+ / CH− | page up / down |
| Channel details (▶ from a channel) | OK | Play · Add/Remove favorite · Catch-up (if the channel has it) |
| Watching live | CH± or ▲ ▼ | next / previous channel |
| Watching live | number keys | jump to that channel number |
| Watching live | OK / Info | show now/next |
| Movie, episode, catch-up | OK / ⏯ | pause / play |
| Movie, episode, catch-up | ◀ ▶ (or ⏪ ⏩) | back / forward 30 s |
| Anywhere | Back | go back. Press twice on the main screen to exit |

Settings tab: account expiry, change login, reload lists.

## Rebuild and reinstall

Needs: the laptop and the TV on the home network, Tizen Studio CLI in `~/tizen-studio`, and the
certificate profile `iptv` (in `~/SamsungCertificate/iptv`).

1. TV Developer Mode must be on with this laptop's IP as host: on the TV open **Apps**, press
   **1 2 3 4 5**, turn Developer Mode **On**, enter the laptop IP (now `<laptop-ip>`), then restart the TV.
   If the laptop's IP changes, do this again.
2. From this folder:

   ```bash
   bash build.sh
   ```

   It runs the tests, packages `app/` into a signed `IPTV.wgt`, installs it on `192.168.1.6` and starts it.
   Other TV IP: `TV=192.168.1.x bash build.sh`.

Reinstalling keeps your login and favorites on the TV.

## Certificate: re-sign over time

The app is installed as a developer app, signed with your Samsung certificate. It is tied to this TV
(device ID `<device-id>`).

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

- **"Could not connect" or channels/guide won't load:** check the home Pi-hole on `<pihole-ip>`
  first. Its blocklists can block IPTV or EPG domains. Look in the Pi-hole query
  log for the provider's domain and allow it.
- **"Cannot play this (no response…)"** after 20 s: the stream is down or uses a format the TV can't play.
  Try another channel. Settings → Reload lists if the provider changed things.
- The TV is on Wi-Fi. If streams stutter, a cable or the 5 GHz band helps more than any app setting.

## Developing on the laptop

```bash
python3 dev/mock_xtream.py     # fake provider + the app at http://localhost:8090 (login: localhost:8090, demo / demo)
node dev/test.js               # helper tests
```

In the browser the keyboard is the remote: arrows, Enter, Esc/Backspace = Back, PgUp/PgDn = CH±,
Space = play/pause, digits. The browser uses hls.js. The TV uses Samsung's AVPlay.
To test on the TV against the fake provider, log in with server `<laptop-ip>:8090`, then clear it via
Settings → Change login.

Files: `app/` is everything that goes on the TV (`lib.js` URL helpers, `app.js` UI/keys/player).
`dev/` holds tests and the fake provider. `docs/` holds the design and plan.
