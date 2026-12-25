#!/bin/bash
# run.sh out site la part extra ; env SEED
S=/tmp/claude-0/s/784147890303/scratchpad; export EXTRA=$S/t/${5:-extra.cjs}; [ "$3" = 1 ] && export LA=1; export LATE=${LATE-1} SEED=${SEED:-7} LOG=1 TOP=${TOP:-20} MAX=${MAX:-1500} SITE=$S/b/$2 JOBS=1
node $S/t/solid-high.cjs $4 $S/o/$1.json > $S/o/$1.txt 2>&1
