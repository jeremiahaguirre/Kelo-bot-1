#!/bin/bash
# bld.sh models... : Blender for each side by side, then the site into b/w
S=/tmp/claude-0/s/792433598853/scratchpad; for m in "$@"; do $S/t/bl.sh $m 4 > $S/bl-$m.txt & done; wait; for m in "$@"; do grep -H "Error\|error" $S/bl-$m.txt; done
cd /home/user/Kelo-bot-1; npm run build:site 2>&1 | tail -1; rm -rf $S/b/w; cp -r _site $S/b/w
