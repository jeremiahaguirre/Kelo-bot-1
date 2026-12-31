#!/bin/bash
# up.sh site port [level]: start la-live, return when ready or dead
S=${TMPDIR:-/tmp}
setsid nohup node scripts/la-live.cjs $1 ${3:-high} $2 > $S/l$2.log 2>&1 & P=$!; echo $P > $S/p$2
for i in $(seq 220); do grep -q ready $S/l$2.log && { echo $2 ready ${i}s; exit 0; }; kill -0 $P 2>/dev/null || { tail -5 $S/l$2.log; exit 1; }; sleep 1; done; echo $2 timeout; exit 1
