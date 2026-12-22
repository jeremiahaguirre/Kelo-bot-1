#!/bin/bash
# scripts/skin-build.sh <skin ids>: build skins in Blender side by side, then say what floats
cd "$(dirname "$0")/.." || exit 1; export PYTHONDONTWRITEBYTECODE=1
for i in "$@"; do (blender -b --python "tools/blender/kelo/skins/$i.py" 2>&1 | grep -E "^KELO |Error|skins/.*line" | head -8) & done; wait
node tests/skin-attach.js "$(echo "$@" | tr ' ' ,)" 2>/dev/null
