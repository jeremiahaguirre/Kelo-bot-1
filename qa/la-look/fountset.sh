#!/bin/bash
# Fountains before (a5cedb9) / after (fix/std-la-look), Low, Medium, High, real 2x
cd "$(dirname "$0")"
BEFORE=/tmp/claude-0/-home-user-Kelo-bot-1/f44bdf08-6f35-5fd7-855a-dda89e4c39b3/scratchpad/wt-fountain-before
for lv in fast balanced high; do
  for side in after before; do
    mkdir -p fset/$lv/$side
    if [ $side = before ]; then root=$BEFORE; else root=/home/user/Kelo-bot-1; fi
    echo "=== $lv $side $(date +%T)"
    KELO_ROOT=$root PORT=8931 SCALE=2 GFX=$lv OUT=$PWD/fset/$lv/$side timeout 3600 node ../vehicles/dev.js fountainrig.js > fset/$lv/$side.log 2>&1
    grep -E "^VIEW|^PUMP|^FX-ALL|page errors|STEP ERROR" fset/$lv/$side.log | sed "s/^/$lv $side: /" | cut -c1-400
    sleep 3
  done
done
echo "=== done $(date +%T)"
