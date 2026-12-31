#!/bin/bash
# counta.sh <build> <seed> [game s]: a new game's morning with each letter answered an hour of his day later, as a player would
S=SCRATCH; n=a-$1-new-$2; node $S/t4/play-check.cjs --out $S/runs/$n --site $S/b/$1 --level fast --day 200 --seed $2 --hour 6 --mode follow --size 240x160 --game ${3:-7200} --every ${3:-7200} --diary --answer 1 > $S/runs/$n.out 2>&1; node $S/x/outings.mjs $n; L=1 node $S/x/idle.mjs $n | cut -c1-400
