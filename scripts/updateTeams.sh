#!/usr/bin/env bash
# Fetches each team's fork, updates ONLY that team's poster folder
# (2027_Exhibition/Teams/<folder>) from their branch, then commits and pushes
# to origin/main. Shared files (teams.js, libraries, loader) are never touched.
#
# Usage:
#   scripts/updateTeams.sh              # update all teams, commit and push
#   scripts/updateTeams.sh Team1        # update just one team
#   scripts/updateTeams.sh --no-push    # update + stage only, no commit/push
#
# Make it executable once:  chmod +x scripts/updateTeams.sh

set -euo pipefail

BRANCH="main"
NO_PUSH=0
ONLY=""

for arg in "$@"; do
  case "$arg" in
    --no-push) NO_PUSH=1 ;;
    *)         ONLY="$arg" ;;
  esac
done

# --- Configure your teams here -------------------------------------------
# Format:  "remote-name|folder|fork-url"
#   remote-name = any short label
#   folder      = the folder under 2027_Exhibition/Teams/ to update
#   fork-url    = the team's fork URL
# Forks are public, so use HTTPS URLs (no SSH keys or sign-in needed).
TEAMS=(
  "team1|Team1|https://github.com/minh261202/Reactive_Signs_2026.git"
  "team2|Team2|https://github.com/muellersar/Reactive_Signs_2026.git"
  "team3|Team3|https://github.com/u-till/Reactive_Signs_2026.git"
  "team4|Team4|https://github.com/derobiiin/Reactive_Signs_2026.git"
  "team5|Team5|https://github.com/TamaBada/Reactive_Signs_2026.git"
  "team6|Team6|https://github.com/abhiiviir/Reactive_Signs_2026.git"
)
# -------------------------------------------------------------------------

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

update_team() {
  local name="$1" folder="$2" url="$3"
  local path="2027_Exhibition/Teams/$folder"

  echo ""
  echo "=== $folder ==="

  # Ensure the remote exists and points at the right URL.
  if git remote get-url "$name" >/dev/null 2>&1; then
    [ "$(git remote get-url "$name")" != "$url" ] && git remote set-url "$name" "$url"
  else
    git remote add "$name" "$url"
  fi

  if ! git fetch "$name" "$BRANCH"; then
    echo "  Fetch failed for $folder, skipping."
    return
  fi

  # Skip a fork that no longer has the poster, so a deleted or renamed folder
  # cannot wipe the poster here.
  if ! git cat-file -e "$name/$BRANCH:$path/index.html" 2>/dev/null; then
    echo "  $path/index.html is missing in the fork, skipping."
    return
  fi

  # Make ONLY this team's folder match their branch exactly and stage the
  # result. Unlike 'git checkout <branch> -- <path>', this also removes files
  # the team deleted. Needs Git 2.23 or newer.
  if ! git restore --source="$name/$BRANCH" --staged --worktree -- "$path"; then
    echo "  Could not update $path, skipping."
    return
  fi

  echo "  Updated $path"
}

for entry in "${TEAMS[@]}"; do
  IFS='|' read -r name folder url <<< "$entry"
  if [ -n "$ONLY" ] && [ "$ONLY" != "$folder" ] && [ "$ONLY" != "$name" ]; then
    continue
  fi
  update_team "$name" "$folder" "$url"
done

echo ""
if git diff --cached --quiet; then
  echo "No team folders changed. Nothing to commit."
  exit 0
fi

if [ "$NO_PUSH" -eq 1 ]; then
  echo "Changes staged but not committed (--no-push). Review with 'git status', then commit/push yourself."
  exit 0
fi

SCOPE="${ONLY:-all teams}"
git commit -m "Update posters ($SCOPE) - $(date '+%Y-%m-%d %H:%M')"
git push origin "$BRANCH"

echo ""
echo "Pushed to origin/$BRANCH. The exhibition computer can now pull the latest."
