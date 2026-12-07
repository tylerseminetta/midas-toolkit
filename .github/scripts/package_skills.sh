#!/usr/bin/env bash
# Zips every folder in skills/ that has a SKILL.md into <out>/<name>.zip,
# with the folder at the top of the zip, the way Claude.ai and ChatGPT expect.
# Fails if a SKILL.md is missing its name or the name doesn't match the folder.
set -euo pipefail
shopt -s nullglob

root="$(cd "$(dirname "$0")/../.." && pwd)"
out="${1:-$root/dist}"
mkdir -p "$out"
out="$(cd "$out" && pwd)"

cd "$root/skills"
count=0
for dir in */; do
  name="${dir%/}"
  if [ ! -f "$name/SKILL.md" ]; then
    echo "Skipping $name: no SKILL.md"
    continue
  fi
  fm_name="$(awk '/^---[[:space:]]*$/{n++; next} n==1 && /^name:/{sub(/^name:[[:space:]]*/, ""); gsub(/["\047[:space:]]/, ""); print; exit}' "$name/SKILL.md")"
  fm_desc="$(awk '/^---[[:space:]]*$/{n++; next} n==1 && /^description:/{print "yes"; exit}' "$name/SKILL.md")"
  if [ "$fm_name" != "$name" ]; then
    echo "::error file=skills/$name/SKILL.md::frontmatter name is '$fm_name' but the folder is '$name'"
    exit 1
  fi
  if [ "$fm_desc" != "yes" ]; then
    echo "::error file=skills/$name/SKILL.md::frontmatter has no description"
    exit 1
  fi
  rm -f "$out/$name.zip"
  zip -qrX "$out/$name.zip" "$name" -x '*.DS_Store' '*/__pycache__/*' '*.pyc'
  echo "Packaged $name.zip ($(du -h "$out/$name.zip" | cut -f1 | tr -d ' '))"
  count=$((count + 1))
done
echo "$count skill zip(s) in $out"
