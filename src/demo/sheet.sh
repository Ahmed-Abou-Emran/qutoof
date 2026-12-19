#!/bin/sh
# usage: sheet.sh <app dir> <out.html> id… — 6 frames per clip side by side, for checking a recording by eye
D=$(cd "$(dirname "$0")" && pwd);APP=$1;OUT=$2;shift 2;T=$(dirname "$OUT")/sheetimg;mkdir -p "$T"
echo '<body style="margin:0;background:#888;font:12px sans-serif">' > "$OUT"
for id in "$@"; do
  f="$APP/demo/clips/$id.mp4";dur=$(DYLD_LIBRARY_PATH=$D/ff $D/ff/ffmpeg -i "$f" 2>&1 | sed -n 's/.*Duration: 00:00:\([0-9.]*\).*/\1/p')
  echo "<div style='display:flex;gap:4px;padding:4px;align-items:flex-start'><b style='width:60px'>$id</b>" >> "$OUT"
  for k in 0 1 2 3 4 5; do t=$(python3 -c "print(round($dur*($k+.5)/6,2))");DYLD_LIBRARY_PATH=$D/ff $D/ff/ffmpeg -y -loglevel error -ss $t -i "$f" -frames:v 1 "$T/$id-$k.png";echo "<img src='sheetimg/$id-$k.png' style='width:150px'>" >> "$OUT";done
  echo "</div>" >> "$OUT"
done
