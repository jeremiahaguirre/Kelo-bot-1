#!/bin/bash
# list.sh <nn>: one list, then the comparison
S=/tmp/claude-0/s/188484402033/scratchpad; cd /home/user/Kelo-bot-1; t=$(date +%s)
LIST=../../early-count/l$1.txt STEP=jobs WHO=new PAGES=2 bash .claude/handoffs/trial-update4c/final/final.sh 1 $S > $S/run-$1.log 2>&1
grep -E 'checker|LET|NOT PASSED|  ' $S/run-$1.log | cut -c1-300; echo "$(( ($(date +%s)-t)/60 )) min"
node .claude/handoffs/early-count/cmp.cjs $S/final1/jobs-new/results.json .claude/handoffs/early-count/l$1.txt
