#!/usr/bin/env bash
# Installs Electron in ~/.local/share/iptv-desktop and adds IPTV to the app menu. Re-run after changing the Electron version.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/.local/share/iptv-desktop"
VER="$(node -p "require('$HERE/package.json').devDependencies.electron")"
mkdir -p "$DEST" "$HOME/.local/share/applications"
npm install --prefix "$DEST" --no-save --no-audit --no-fund --loglevel=error "electron@$VER"
node "$DEST/node_modules/electron/install.js"  # Electron 45 fetches its binary here (checked against checksums.json)
BIN="$DEST/node_modules/electron/dist/electron"
cat > "$HOME/.local/share/applications/iptv.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=IPTV
Comment=Live TV, movies and series
Exec="$BIN" "$HERE"
Icon=$HERE/icon.png
Categories=AudioVideo;Video;TV;
StartupWMClass=IPTV
DESKTOP
# Ubuntu 23.10+ blocks the sandbox Electron needs unless an AppArmor profile allows it (like Ubuntu's own for Chrome).
if [ "$(sysctl -n kernel.apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = 1 ] && [ ! -f /etc/apparmor.d/iptv-electron ]; then
  echo "One-time step (needs your password): sudo bash $HERE/apparmor.sh"
fi
echo "Installed. Open IPTV from the app menu."
