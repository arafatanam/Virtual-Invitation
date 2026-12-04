#!/bin/bash
# Phone-sized screenshots of a type at chosen timeline positions, plus a contact sheet.
#   bash tools/shots.sh <N> <name> dp1 dp2 ...         e.g.  bash tools/shots.sh 3 all 0 2.9 4.3 7.6 9.8 14.6 17.4
# Needs a local server on port 8766 serving the repo root:  python -m http.server 8766   (run it in the background)
# Saves _work/type-<N>/<name>_<dp>.png and _work/type-<N>/<name>_sheet.jpg.
# Headless browsers can't go narrower than ~490 px, so test at 500 x 1082; they also don't run the autoplay, so each
# shot jumps straight to its position with #settle&dp=...
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; N=$1; pre=$2; shift 2
OUT="$ROOT/_work/type-$N"; mkdir -p "$OUT/prof"
E="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
[ -f "$E" ] || E="$(command -v msedge || command -v chrome || command -v google-chrome || command -v chromium)"
for d in "$@"; do
  rm -f "$OUT/${pre}_$d.png"
  "$E" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=500,1082 --virtual-time-budget=9000 \
    --user-data-dir="$OUT/prof/$RANDOM$RANDOM" --screenshot="$OUT/${pre}_$d.png" "http://localhost:8766/type-$N/#settle&dp=$d" >/dev/null 2>&1
  for i in $(seq 1 60); do [ -f "$OUT/${pre}_$d.png" ] && break; sleep 0.5; done; sleep 0.3
done
rm -rf "$OUT/prof"
python - "$OUT" "$pre" "$@" <<'PY'
import sys; from PIL import Image, ImageDraw
O, pre, ds = sys.argv[1], sys.argv[2], sys.argv[3:]
ims = [Image.open(f'{O}/{pre}_{d}.png').convert('RGB').resize((250, 541)) for d in ds]
cols = min(6, len(ims)); rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (cols * 254, rows * 561), 'white')
for i, (im, d) in enumerate(zip(ims, ds)):
    S.paste(im, ((i % cols) * 254, (i // cols) * 561)); ImageDraw.Draw(S).text(((i % cols) * 254 + 4, (i // cols) * 561 + 544), 'dp ' + d, fill='black')
S.save(f'{O}/{pre}_sheet.jpg', quality=85); print(f'saved {O}/{pre}_sheet.jpg')
PY
