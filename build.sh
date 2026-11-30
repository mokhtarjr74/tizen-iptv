#!/usr/bin/env bash
# Package app/ as a signed .wgt and install it on the TV.
# Usage: ./build.sh            (TV at 192.168.1.6, certificate profile "iptv")
#        TV=1.2.3.4 PROFILE=other ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
TV="${TV:-192.168.1.6}"
PROFILE="${PROFILE:-iptv}"
TIZEN="$HOME/tizen-studio/tools/ide/bin/tizen"
SDB="$HOME/tizen-studio/tools/sdb"

node dev/test.js
rm -rf build && mkdir build && cp -r app/. build/          # package only the app, not git/dev files
rm -rf build/vendor                                         # hls.js is for the browser/laptop; the TV uses AVPlay
"$TIZEN" package -t wgt -s "$PROFILE" -o . -- build
rm -rf build
"$SDB" connect "$TV"
"$TIZEN" install -s "$TV:26101" -n IPTV.wgt
"$TIZEN" run -s "$TV:26101" -p IpTvHome01.IPTV
