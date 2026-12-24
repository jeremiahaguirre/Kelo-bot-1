#!/bin/bash
S=/tmp/claude-0/s/535066831056/scratchpad; O=$1; R=$2; shift 2; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g)
for r in $(seq $R); do for s in "$@"; do A=$S/live/_site; B=$S/b/$s; sg=1; if [ $((r%2)) = 0 ]; then T=$A; A=$B; B=$T; sg=-1; fi
node scripts/perf-same.cjs $A $B high ${AREA:-town} ${F:-240} 1 2>&1 | grep '^high' | sed -E "s/^/$s sign $sg /" >> $O; done; done
python3 $S/tools/sum.py $O
