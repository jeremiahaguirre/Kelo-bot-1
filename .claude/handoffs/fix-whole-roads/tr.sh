#!/bin/bash
# tr.sh <build> <la> <part...> : traced plays, name t-<part>-<la>-<build>, four slots shared
S=/tmp/claude-0/s/062756894468/scratchpad/T; export NODE_PATH=$(npm root -g) SEED=${SEED:-7} LATE=${LATE-1}; b=$1; la=$2; shift 2
for p in "$@"; do P=$p bash $S/t/run.sh t-$p-$la-$b $b $la x$p tr.cjs & done; wait
