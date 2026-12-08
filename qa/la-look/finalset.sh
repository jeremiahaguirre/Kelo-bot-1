#!/bin/bash
# The final home/LA set: Low, Medium, High; before (unchanged fix/std-la) and after (fix/std-la-look); real 2x
cd "$(dirname "$0")"
BEFORE=/tmp/claude-0/-home-user-Kelo-bot-1/f44bdf08-6f35-5fd7-855a-dda89e4c39b3/scratchpad/wt-la-before
for lv in fast balanced high; do
  for side in after before; do
    mkdir -p final/$lv/$side
    if [ $side = before ]; then root=$BEFORE; else root=/home/user/Kelo-bot-1; fi
    echo "=== $lv $side $(date +%T)"
    KELO_ROOT=$root SCALE=2 GFX=$lv OUT=$PWD/final/$lv/$side timeout 3600 node ../vehicles/dev.js larig.js > final/$lv/$side.log 2>&1
    grep -E "^VIEW|^wet|page errors|STEP ERROR" final/$lv/$side.log | sed "s/^/$lv $side: /" | cut -c1-600
  done
done
# Low, after, again (the first ran before each dry view was reset dry; one frame was 1x)
mkdir -p final/fast/after2
echo "=== fast after2 $(date +%T)"
KELO_ROOT=/home/user/Kelo-bot-1 SCALE=2 GFX=fast OUT=$PWD/final/fast/after2 timeout 3600 node ../vehicles/dev.js larig.js > final/fast/after2.log 2>&1
grep -E "^VIEW|^wet|page errors|STEP ERROR" final/fast/after2.log | sed "s/^/fast after2: /" | cut -c1-600
echo "=== done $(date +%T)"
