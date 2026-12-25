#!/bin/bash
# run.sh out site la part extra outdir ; env SEED
S=/tmp/claude-0/s/438609890387/scratchpad; export EXTRA=$S/sc/${5:-none.cjs}; [ "$3" = 1 ] && export LA=1; export LATE=${LATE-1} SEED=${SEED:-7} LOG=1 TOP=${TOP:-20} MAX=${MAX:-1500} SITE=$S/b/$2 JOBS=1
O=$S/${6:-o}; node $S/sc/solid-high.cjs $4 $O/$1.json > $O/$1.txt 2>&1
echo "$1 $(date +%T)" >> $O/done.txt
