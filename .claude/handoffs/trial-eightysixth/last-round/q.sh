#!/bin/bash
# q.sh <list> <P>: lines "out site la part extra seed late max"
S=/tmp/claude-0/s/834254377606/scratchpad; export NODE_PATH=$(npm root -g)
xargs -P $2 -L1 bash -c 'LATE=$6; [ "$LATE" = 0 ] && LATE=; export LATE SEED=$5 MAX=$7; s=$(date +%s); timeout $(($7+300)) '$S'/t/run.sh $0 $1 $2 $3 $4; echo "$0 exit $? $(($(date +%s)-s)) s" >> '$S'/o/done.txt' < $1
