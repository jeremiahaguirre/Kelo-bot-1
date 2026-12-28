#!/bin/bash
# bld.sh name : syntax check of what changed, build:site, copied to <scratchpad>/name (a new name each time: running plays read theirs from disk)
S=/tmp/claude-0/s/841371753983/scratchpad; [ -e $S/$1 ] && { echo "$1 is there already"; exit 1; }
cd /home/user/Kelo-bot-1; for f in js/*.js; do node --check $f || exit 1; done; npm run build:site > $S/o/bld.txt 2>&1 || { tail -5 $S/o/bld.txt; exit 1; }; cp -r _site $S/$1; grep -o 'build [0-9a-f]*' $S/o/bld.txt | tail -1
