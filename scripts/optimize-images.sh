#!/usr/bin/env bash
# Resize + recompress bundled photos for mobile (macOS `sips`, no extra deps).
# Usage: scripts/optimize-images.sh <file-or-dir> [...]
set -euo pipefail
for target in "$@"; do
  find "$target" -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' \) | while read -r f; do
    case "$f" in */avatars/*) max=512 ;; *) max=1200 ;; esac
    out="${f%.*}.jpg"
    sips -s format jpeg -s formatOptions 72 -Z "$max" "$f" --out "$out" >/dev/null
    [ "$f" != "$out" ] && rm "$f"
    echo "optimized $(du -h "$out" | cut -f1)  $out"
  done
done
