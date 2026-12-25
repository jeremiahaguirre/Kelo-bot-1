#!/bin/bash
# v9at.sh <sha> <work dir> [part]: builds that commit in a worktree of its own and plays the bowser trip on High with this checkout's checker (about a minute; three at once are fine)
R=$(git rev-parse --show-toplevel); W=$2/w-$1; [ -d "$W" ] || { git worktree add -q --detach "$W" "$1"; ln -s "$R/node_modules" "$W/node_modules"; (cd "$W" && npm run build:site >/dev/null 2>&1); }
cd "$R"; SITE=$W/_site LEVEL=high JOBS=1 node scripts/solid-check.cjs ${3:-v9} "$2/v9-$1.json" > "$2/v9-$1.log" 2>&1; echo "$1 $(grep 'steps not done' "$2/v9-$1.log") $(sed -n 2p "$2/v9-$1.log" | cut -c1-90)"
