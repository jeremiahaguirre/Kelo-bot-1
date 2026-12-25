#!/bin/bash
# all.sh tag site [seed] : all 24, four browsers, into p/
S=/tmp/claude-0/s/463513974989/scratchpad; unset ONLY; for i in 0 1 2 3 4 5 6 7; do echo "cab$i-$1 $2 0 cab$i solid-cabs.cjs"; done | SEED=${3:-7} xargs -P 4 -L1 $S/t/run.sh; mv $S/o/cab?-$1.json $S/p/
