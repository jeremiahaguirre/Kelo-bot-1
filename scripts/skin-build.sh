#!/bin/bash
# scripts/skin-build.sh <skin ids>: build skins in Blender side by side (three at a time), then say what floats. Needs: apt-get install -y blender python3-numpy
cd "$(dirname "$0")/.." || exit 1; export PYTHONDONTWRITEBYTECODE=1; made=$(mktemp -d)
one() { blender -b --python "tools/blender/kelo/skins/$1.py" > "$2/$1.log" 2>&1; grep -E "^KELO |^KELO_FAR|^KELO_DRESS|Error|skins/.*line" "$2/$1.log" | head -8; grep -q "^KELO_FAR" "$2/$1.log" || { echo "$1 NOT BUILT: its old file stays"; touch "$2/bad"; }; }; export -f one
printf '%s\n' "$@" | xargs -P 3 -I{} bash -c 'one {} '"$made"
[ -e "$made/bad" ] && exit 1
node tests/skin-attach.js "$(echo "$@" | tr ' ' ,)" 2>/dev/null
