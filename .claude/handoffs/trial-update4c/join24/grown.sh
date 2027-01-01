#!/bin/bash
# grown.sh <scratchpad> <share-x.txt>...: the grown list part by part, in that order, on b/new; stops before the next part when <scratchpad>/STOP is there
S=$1; shift; cd /home/user/Kelo-bot-1; for p in "$@"; do [ -f $S/STOP ] && { echo "stopped before $p"; break; }; echo "$(date -u +%H:%M) $p"; STEP=grown WHO=new PAGES=${PAGES:-2} GROWN=$p LIST=part1.txt bash .claude/handoffs/trial-update4c/final/final.sh 9 $S; done; echo "$(date -u +%H:%M) end"
