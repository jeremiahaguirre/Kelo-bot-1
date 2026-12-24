#!/bin/bash
# ab.sh <out> <rounds> <area> : new and live against live, order swapped each round
S=/tmp/claude-0/s/658310129507/scratchpad; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g) REST=${REST-3600}
L=$S/live/_site
for r in $(seq $2); do for s in new live; do B=$S/b/$s; A=$L; sg=1; [ $((r%2)) = 0 ] && { T=$A; A=$B; B=$T; sg=-1; }
node scripts/perf-same.cjs $A $B high $3 ${F:-240} 2 2>&1 | grep -E '^high|page error:' | sed -E "s/^high/$s sign $sg high/" >> $1; done; done
python3 .claude/handoffs/trial-eightysixth/sum.py $1; grep -o 'he at most.*' $1 | sort | uniq -c
