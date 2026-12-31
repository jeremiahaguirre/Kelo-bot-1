#!/bin/bash
# tow.sh <live|new> <la 0|1> <regex> : one game at a time
S=SCRATCH; w=$1; la=$2; o=$S/tow-la$la-$w; mkdir -p $o
[ $la = 1 ] && L="--la 1"; cd /home/user/Kelo-bot-1
export HOLD=$S/HOLD; exec node $S/t4/all-jobs.cjs --site $S/b/$w $L --touch 1 --trace 1 --jobs 1 --group 1 --cap2 4000 --known $S/known-$w-la$la.json --out $o --only "$3" > $o.log 2>&1
