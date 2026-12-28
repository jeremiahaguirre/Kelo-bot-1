#!/bin/bash
# hj.sh build out : haul:paver far, traced (any of the four slots)
cd /tmp/claude-0/s/062756894468/scratchpad/T/tp; while :; do for i in 1 2 3 4; do exec 9>/tmp/claude-0/s/062756894468/scratchpad/T/slot/$i; flock -n 9 && break 2; done; sleep 1; done
export NODE_PATH=$(npm root -g) SEED=7 LATE=1 LA=1 LOG=1 JOBS=1 MAX=3000 JMAX=2500 J=pav PREP= SITE=/tmp/claude-0/s/062756894468/scratchpad/T/b/$1 EXTRA=/tmp/claude-0/s/062756894468/scratchpad/T/tp/jt.cjs RUN="$(node mkrun.js)"
timeout 3200 node /tmp/claude-0/s/062756894468/scratchpad/T/t/solid-high.cjs jt /tmp/claude-0/s/062756894468/scratchpad/T/o/$2.json > /tmp/claude-0/s/062756894468/scratchpad/T/o/$2.txt 2>&1
