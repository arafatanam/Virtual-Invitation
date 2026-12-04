#!/bin/bash
# Capture a type's link preview (the opening screen, 1200 x 630) into type-<N>/img/og.jpg.
#   bash tools/og.sh <N>          (needs the local server on port 8766, like shots.sh)
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; N=$1; OUT="$ROOT/_work/type-$N"; mkdir -p "$OUT"
E="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
[ -f "$E" ] || E="$(command -v msedge || command -v chrome || command -v google-chrome || command -v chromium)"
rm -f "$OUT/og.png"
"$E" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --virtual-time-budget=15000 \
  --user-data-dir="$OUT/prof-og$RANDOM" --screenshot="$OUT/og.png" "http://localhost:8766/type-$N/#og" >/dev/null 2>&1
for i in $(seq 1 60); do [ -f "$OUT/og.png" ] && break; sleep 0.5; done; rm -rf "$OUT"/prof-og*
python -c "from PIL import Image; Image.open(r'$OUT/og.png').convert('RGB').save(r'$ROOT/type-$N/img/og.jpg', quality=86)" && echo "saved type-$N/img/og.jpg"
