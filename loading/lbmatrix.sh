#!/bin/bash
cd "$(dirname "$0")"; S="$1"; SITE="$2"; TAG="$3"
for form in desktop phone; do for gfx in fast high; do for net in none 4g; do
  SITE=$SITE GFX=$gfx FORM=$form NET=$net PORT=8971 timeout 1800 node loadbase.js 2>&1 | grep -a "^LB" | sed "s/^/$TAG /"
done; done; done
echo LBM_DONE $TAG
