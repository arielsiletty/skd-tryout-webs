#!/usr/bin/env bash
# Optimasi avatar decoration (ala Discord) dari folder `ava-decoroation/` ke
# `public/assets/decorations/deco-01..14.gif` (+ poster PNG statis untuk
# prefers-reduced-motion). Sumber GIF 288px/25fps (~30 MB total) terlalu berat
# untuk web, jadi di-resize ke 160px/15fps dengan palet 128 warna.
#
# Pemakaian (dari root proyek): bash scripts/build-decorations.sh
# Butuh: ffmpeg (lokal). Sumber asli tidak diubah.
set -euo pipefail
cd "$(dirname "$0")/.."

SRC="ava-decoroation"
OUT="public/assets/decorations"
mkdir -p "$OUT"

# Urutan stabil & unik (satu berkas duplikat di sumber dilewati):
# timestamp -> deco-XX. Lihat src/lib/avatar/decorations.ts untuk nama & label.
MAP=(
  "1797621744235:01"
  "1797622465228:02"
  "1797622477894:03"
  "1797622484203:04"
  "1797622490085:05"
  "1797622496222:06"
  "1797622512592:07"
  "1797622518187:08"
  "1797622528983:09"
  "1797622541796:10"
  "1797622547638:11"
  "1797622557116:12"
  "1797622562948:13"
  "1797622595506:14"
)

total=0
for pair in "${MAP[@]}"; do
  ts="${pair%%:*}"
  num="${pair##*:}"
  src="$SRC/discord_avatar_decoration_animated_${ts}.gif"
  out="$OUT/deco-${num}.gif"
  if [[ ! -f "$src" ]]; then
    echo "✗ sumber tidak ditemukan: $src" >&2
    exit 1
  fi
  ffmpeg -loglevel error -y -i "$src" \
    -vf "fps=15,scale=160:160:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle" \
    -loop 0 "$out"
  # Poster statis (frame ~0,8 dtk) untuk prefers-reduced-motion / placeholder.
  ffmpeg -loglevel error -y -i "$src" \
    -vf "select=eq(n\,20),scale=160:160:flags=lanczos" -vframes 1 "$OUT/deco-${num}.png"
  size=$(stat -c%s "$out")
  total=$((total + size))
  printf "✓ deco-%s ← %s (%s KB)\n" "$num" "$(basename "$src")" "$((size / 1024))"
done
echo "Selesai: 14 dekorasi (${total} byte ≈ $((total / 1024 / 1024)) MB) → $OUT"
