#!/usr/bin/env bash
# Renders a skill page's hero.html to hero.png (1600x900) next to it, with Chrome.
# Usage: .github/scripts/make_hero.sh examples/<name>/hero.html
set -euo pipefail
src="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
out="${src%.html}.png"
chrome=""
for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "$(command -v google-chrome || true)" "$(command -v chromium || true)" "$(command -v chromium-browser || true)"; do
  if [ -n "$c" ] && [ -x "$c" ]; then chrome="$c"; break; fi
done
if [ -z "$chrome" ]; then echo "Chrome or Chromium is needed to render the hero image." >&2; exit 1; fi
"$chrome" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1600,900 --screenshot="$out" "file://$src" >/dev/null 2>&1
echo "Wrote $out"
