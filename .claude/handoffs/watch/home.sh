#!/bin/bash
# home.sh <name> <save> <level> <day> <seed> <1|2> [site]: half a home day, 6:00 to 15:00 or 15:00 to 24:00 (2 goes on from the save of 1, the clock 16260 s on)
S=SCRATCH; if [ $6 = 1 ]; then sv=$2; X="--hour 6"; else sv=$1-1-end; X="--hour 15 --later 16260"; fi
node $S/t4/play-check.cjs --out $S/runs/$1-$6 --site $S/b/${7:-r14} --save $S/saves/$sv.json --level $3 --day $4 --seed $5 $X --mode follow --size 480x300 --game 16200 --every ${EV:-20} --diary --touch --big --raw --keep $S/saves/$1-$6-end.json > $S/runs/$1-$6.out 2>&1; tail -3 $S/runs/$1-$6.out | cut -c1-400
