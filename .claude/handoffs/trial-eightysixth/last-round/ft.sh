#!/bin/bash
S=/tmp/claude-0/s/834254377606/scratchpad; cd /home/user/Kelo-bot-1; export REST=3600; L=$S/b/live
one(){ B=$S/b/$5; A=$L; sg=1; [ $(($4%2)) = 0 ] && { T=$A; A=$B; B=$T; sg=-1; }
 HOUR=$2 timeout 900 node scripts/perf-same.cjs $A $B $1 $3 240 2 2>&1 | grep -E "^$1 |rror:" | sed -E "s/^$1/$5 sign $sg h$2-$1/" >> $S/o/ft3.txt; }
for r in 1 2 3 4; do for w in n3 live; do one high 22 town,street $r $w; one fast 12 street $r $w; done; echo "round $r $(date +%T)" >> $S/o/ft3.txt; done
