#!/bin/bash
# grown.sh <build> <outname> [first n]: the entries of final/grown.txt on a player far on, LA unlocked, one game at a time
S=SCRATCH; cd /home/user/Kelo-bot-1; RE="^($(sed 's/[][().*+?^$|\\/{}]/\\&/g' .claude/handoffs/trial-update4c/final/grown.txt | head -n ${3:-999} | paste -sd'|'))\$"
export HOLD=$S/HOLD; exec node $S/t4/all-jobs.cjs --site $S/b/$1 --la 1 --grown 1 --touch 1 --jobs 1 --group 1 --cap2 4000 --known $S/known-$1-la1.json --out $S/$2 --only "$RE" > $S/$2.log 2>&1
