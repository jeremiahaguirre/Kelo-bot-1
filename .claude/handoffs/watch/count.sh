#!/bin/bash
# count.sh <build> <save|new> <day> <seed> [game s]: his day from 6:00 without pictures and checker, for the table. new: a new game
S=SCRATCH; n=c-$1-$2-$4; V="--save $S/saves/$2.json"; [ $2 = new ] && V=""; node $S/t4/play-check.cjs --out $S/runs/$n --site $S/b/$1 $V --level fast --day $3 --seed $4 --hour 6 --mode follow --size 240x160 --game ${5:-7200} --every ${5:-7200} --diary > $S/runs/$n.out 2>&1; L=1 node $S/x/outings.mjs $n
