#!/usr/bin/env bash
# Lets this one Electron binary use its sandbox on Ubuntu 23.10+, the same way Ubuntu's own profile does for Chrome.
set -euo pipefail
U="${SUDO_USER:-$USER}"; H="$(getent passwd "$U" | cut -d: -f6)"
BIN="$H/.local/share/iptv-desktop/node_modules/electron/dist/electron"
cat > /etc/apparmor.d/iptv-electron <<PROFILE
abi <abi/4.0>,
include <tunables/global>

profile iptv-electron $BIN flags=(unconfined) {
  userns,
  include if exists <local/iptv-electron>
}
PROFILE
apparmor_parser -r /etc/apparmor.d/iptv-electron
echo "AppArmor profile loaded for $BIN"
