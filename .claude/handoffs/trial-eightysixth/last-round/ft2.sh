#!/bin/bash
# ft2.sh <scratch> <new> <rounds>: frame times, new against live and live against itself, in turns; alone on the machine
S=$1; NEW=$2; cd /home/user/Kelo-bot-1; export REST=3600 NODE_PATH=$(npm root -g); L=$S/b/live; F=$S/o/ft.txt
one(){ B=$S/b/$5; A=$L; sg=1; [ $(($4%2)) = 0 ] && { T=$A; A=$B; B=$T; sg=-1; }
 HOUR=$2 timeout 900 node scripts/perf-same.cjs $A $B $1 $3 240 2 2>&1 | grep -E "^$1 |rror" | sed -E "s/^$1/$5 sign $sg h$2-$1/" >> $F; }
for r in $(seq $3); do for w in $NEW live; do for l in high fast; do one $l 12 town,farm,street,beach $r $w; one $l 12 drive $r $w; one $l 22 town,street $r $w; done; done; echo "round $r $(date +%T)" >> $F; done
