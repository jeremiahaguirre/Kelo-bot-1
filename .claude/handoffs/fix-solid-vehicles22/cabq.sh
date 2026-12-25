#!/bin/bash
# cabq.sh tag:site... : all 24 on each, four at a time
S=/tmp/claude-0/s/048200157698/scratchpad; for ts in "$@"; do for i in 0 1 2 3 4 5 6 7; do echo "cab$i-${ts%%:*} ${ts##*:} 0 cab$i solid-cabs.cjs"; done; done | xargs -P 4 -L1 $S/t/run.sh; for ts in "$@"; do mv $S/o/cab?-${ts%%:*}.json $S/p/; done
