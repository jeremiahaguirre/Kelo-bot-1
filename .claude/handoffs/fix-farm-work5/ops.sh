#!/bin/bash
# ops.sh <build> <op...>: two at a time
S=/tmp/claude-0/s/687964006468/scratchpad; B=$1; shift; mkdir -p $S/ops-$B; cd /home/user/Kelo-bot-1
printf '%s\n' "$@" | xargs -P 2 -I{} sh -c 'QUIET=1 node .claude/handoffs/fix-farm-work4/field-job.cjs '$S/$B' "{}" > '$S/ops-$B'/"{}".log 2>&1'
echo done >> $S/ops-$B/all
