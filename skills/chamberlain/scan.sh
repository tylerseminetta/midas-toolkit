#!/bin/bash
# Chamberlain scanner. Read only: it never writes anything and never runs git fetch.
# Its only network call is an optional `gh pr list`, when the GitHub CLI is installed.
export GIT_OPTIONAL_LOCKS=0 GIT_TERMINAL_PROMPT=0 GIT_PAGER=cat LC_ALL=C
now=$(date +%s)
to_epoch() { date -j -f %Y-%m-%d "$1" +%s 2>/dev/null || date -d "$1" +%s; }
if [ "$1" = "--days-until" ]; then
  today=$(to_epoch "$(date +%Y-%m-%d)")
  echo "$2: $(( ( $(to_epoch "$2") - today + 43200 ) / 86400 )) days from today"
  exit 0
fi
echo "today: $(date '+%Y-%m-%d %A %H:%M')"
for p in "$@"; do
  echo; echo "## $p"
  [ -d "$p" ] || { echo "missing: folder not found"; continue; }
  if ! git -C "$p" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    echo "git: no, so nothing here is versioned or backed up"
    echo "files changed most recently:"
    (cd "$p" && find . -maxdepth 3 -type f ! -path '*/.*' -print0 | xargs -0 -I{} sh -c 'echo "$(date -r "$1" +%s) $1"' _ {} 2>/dev/null) |
      sort -rn | head -5 | while read -r t f; do echo "  ${f#./}: $(( (now - t) / 86400 )) days ago"; done
    continue
  fi
  top=$(git -C "$p" rev-parse --show-toplevel)
  echo "branch: $(git -C "$top" branch --show-current)"
  echo "uncommitted changes: $(git -C "$top" status --porcelain | wc -l | tr -d ' ')"
  oldest=$(cd "$top" && git ls-files -m -o --exclude-standard -z | xargs -0 -I{} date -r {} +%s 2>/dev/null | sort -n | head -1)
  [ -n "$oldest" ] && echo "oldest uncommitted change: $(( (now - oldest) / 86400 )) days ago"
  remote=$(git -C "$top" remote | head -1)
  echo "remote: ${remote:-NONE, so every branch lives only on this computer}"
  if [ -n "$remote" ]; then
    git -C "$top" for-each-ref --format='%(refname:short)|%(upstream:short)|%(upstream:track)' refs/heads |
      while IFS='|' read -r b up track; do
        if [ -z "$up" ]; then
          git -C "$top" show-ref --verify --quiet "refs/remotes/$remote/$b" || echo "not pushed: $b (never pushed)"
        else
          case "$track" in *ahead*) echo "not pushed: $b $track" ;; esac
        fi
      done
  fi
  echo "commits in the last 7 days: $(git -C "$top" rev-list --count --since='7 days ago' --branches)"
  echo "last commit: $(git -C "$top" log -1 --format='%cr: %s' 2>/dev/null || echo none)"
  echo "extra worktrees: $(( $(git -C "$top" worktree list | wc -l) - 1 ))"
  if [ -z "$remote" ]; then
    echo "open PRs: not checked (no remote)"
  elif ! command -v gh >/dev/null; then
    echo "open PRs: not checked (GitHub's gh tool isn't installed)"
  else
    prs=$(cd "$top" && gh pr list --limit 10 --json number,title,isDraft --jq '.[] | "open PR #\(.number): \(.title)\(if .isDraft then " (draft)" else "" end)"' 2>/dev/null) && echo "${prs:-open PRs: none}" || echo "open PRs: not checked (gh isn't signed in, or this repo isn't on GitHub)"
  fi
  sessions="$HOME/.claude/projects/$(printf %s "$top" | sed 's/[^A-Za-z0-9]/-/g')"
  last=$(ls -t "$sessions"/*.jsonl 2>/dev/null | head -1)
  if [ -n "$last" ]; then echo "last Claude Code session: $(( (now - $(date -r "$last" +%s)) / 86400 )) days ago"; fi
done
exit 0
