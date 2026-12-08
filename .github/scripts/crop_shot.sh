#!/usr/bin/env bash
# Crops a full page screenshot to its first screen, for the gallery on a skill page.
# Laptop shots (wider than 600px) become 1280x800, phone shots become 390x844.
# Usage: .github/scripts/crop_shot.sh <in.png> <out.png>   (macOS, uses sips)
set -euo pipefail
in="$1"; out="$2"
w=$(sips -g pixelWidth "$in" | awk '/pixelWidth/{print $2}')
h=$(sips -g pixelHeight "$in" | awk '/pixelHeight/{print $2}')
if [ "$w" -gt 600 ]; then ch=$(( w * 800 / 1280 )); else ch=$(( w * 844 / 390 )); fi
[ "$ch" -gt "$h" ] && ch=$h
mkdir -p "$(dirname "$out")"
# sips treats an offset of 0 0 as "centered", so start one pixel in to crop from the top.
sips -c "$ch" "$w" --cropOffset 1 1 "$in" --out "$out" >/dev/null
echo "Wrote $out (${w}x${ch})"
